# Entorno de pruebas en AWS (Amplify + EC2) — SCTF

> **Estado:** entorno de **pruebas funcionales**, no de producción. **Región:** `us-east-2` (Ohio).
> **Decisión:** [ADR-013](../04-arquitectura/05-decisiones/ADR-013-entorno-pruebas-aws.md). **Producción:** sigue gobernada por [ADR-012](../04-arquitectura/05-decisiones/ADR-012-despliegue-administrado.md).

## Arquitectura

```mermaid
flowchart LR
    Tester["Tester (navegador)"] -->|"HTTPS + Basic Auth"| Amp["AWS Amplify Hosting · Next.js SSR (apps/web)"]
    Amp -->|"HTTPS · Bearer MANAGEMENT_API_KEY (solo servidor)"| Caddy
    Curl["Pruebas de telemetría (curl / OsmAnd)"] -->|HTTPS| Caddy
    subgraph EC2["EC2 t4g.small · Docker Compose · us-east-2"]
        Caddy["Caddy :443 (Let's Encrypt)"] --> API["API NestJS :4001"]
        API --> PG[("TimescaleDB pg15 · volumen EBS")]
    end
    GH["GitHub · rama deploy/aws-test"] -->|"push dispara build"| Amp
    Dev["Laptop"] -->|"scripts/aws/aws-deploy-api.sh (SSH)"| EC2
```

- La **web** (Next.js 15 con SSR) se despliega en **Amplify Hosting** (plataforma `WEB_COMPUTE`) desde la rama **`deploy/aws-test`**. Amplify solo compila cuando usted hace push o merge a esa rama.
- La **API** y **PostgreSQL + TimescaleDB** corren en **una instancia EC2** con Docker Compose. Caddy termina HTTPS con un certificado público de Let's Encrypt usando el dominio `<ip-con-guiones>.sslip.io`, por lo que no hace falta comprar un dominio.
- La web llama a la API **solo desde el servidor** (`apps/web/src/lib/api.ts` es `server-only`): el navegador nunca ve `MANAGEMENT_API_KEY` y no se necesita CORS efectivo.
- Amplify no puede ejecutar NestJS ni PostgreSQL, y **Amazon RDS no ofrece la extensión `timescaledb`** que requiere la migración `V004__telemetria.sql` (`create_hypertable`). Por eso la API y la base van en EC2.

> [!WARNING]
> La web **no tiene inicio de sesión** (`ALLOW_TEMP_MANAGEMENT_AUTH=true`): cualquiera que llegue a la URL podría crear o borrar datos. Este runbook activa **Basic Auth de Amplify** en la rama. No cargue datos reales ni personales.

## Costo estimado (us-east-2, bajo demanda, 24/7)

| Concepto | USD/mes aprox. |
|---|---:|
| EC2 `t4g.small` | ~12 |
| EBS gp3 30 GB | ~2.4 |
| IPv4 pública / Elastic IP | ~3.7 |
| Amplify (builds, SSR y hosting con uso ligero de pruebas) | ~1–5 |
| **Total** | **~18–25** |

Valide precios actuales en la [calculadora de AWS](https://calculator.aws/). Apagar la instancia cuando no se pruebe reduce el cómputo; la IP elástica y el volumen siguen cobrándose. Más abajo se crea un presupuesto con alerta a USD 30.

## 0. Requisitos y credenciales

1. **AWS CLI v2** y **uv**. El instalador oficial (`curl -fsSL 'https://awscli.amazonaws.com/v2/install.sh' | bash`) deja `aws` en `~/.local/bin`.
2. **AWS Agent Toolkit** (opcional, para usar el servidor MCP de AWS desde el asistente de IA): siga las [instrucciones oficiales](https://raw.githubusercontent.com/aws/agent-toolkit-for-aws/refs/heads/main/setup-instructions/setup.md). Se configura con la región por defecto `us-east-2` y la **nueva experiencia de AWS** (se habla de «proyecto»). Excepción documentada por AWS: el servicio Agent Toolkit solo está disponible en `us-east-1`, de modo que únicamente los comandos `aws configure agent-toolkit` y `aws agent-toolkit ...` llevan `--region us-east-1`. Todo lo demás usa `us-east-2`.
3. Inicie sesión y compruebe la identidad (el login abre el navegador; las credenciales duran 12 h y se renuevan hasta 90 días):

```bash
export AWS_PROFILE=<su-perfil>
export AWS_REGION=us-east-2 AWS_DEFAULT_REGION=us-east-2
aws configure set region us-east-2 --profile "$AWS_PROFILE"
aws login --region us-east-2 --profile "$AWS_PROFILE"
aws sts get-caller-identity
export ACCOUNT_ID="$(aws sts get-caller-identity --query Account --output text)"
```

## 1. Código: rama `deploy/aws-test`

Amplify compila desde GitHub. Publique **commits revisados** (el despliegue de la API puede enviar su árbol de trabajo, pero la web siempre sale de la rama):

```bash
git push origin <commit-o-rama-local>:refs/heads/deploy/aws-test
```

Debe incluir `amplify.yml`, `apps/web/next.config.mjs`, `infrastructure/aws/**`, `scripts/aws/**` y `packages/database/scripts/smoke.ts`. Ante cada cambio que desee ver en la web, vuelva a ejecutar el push; sin push no hay build.

## 2. Presupuesto de seguridad (alerta a USD 30)

```bash
cat > /tmp/sctf-budget.json <<'JSON'
{"BudgetName":"sctf-test-monthly","BudgetLimit":{"Amount":"30","Unit":"USD"},"TimeUnit":"MONTHLY","BudgetType":"COST"}
JSON
cat > /tmp/sctf-budget-notifications.json <<'JSON'
[{"Notification":{"NotificationType":"ACTUAL","ComparisonOperator":"GREATER_THAN","Threshold":80,"ThresholdType":"PERCENTAGE"},
  "Subscribers":[{"SubscriptionType":"EMAIL","Address":"<su-correo>"}]}]
JSON
aws budgets create-budget --account-id "$ACCOUNT_ID" \
  --budget file:///tmp/sctf-budget.json --notifications-with-subscribers file:///tmp/sctf-budget-notifications.json
```

## 3. Red y acceso (grupo de seguridad y llave SSH)

```bash
VPC_ID="$(aws ec2 describe-vpcs --filters Name=isDefault,Values=true --query 'Vpcs[0].VpcId' --output text)"
MY_IP="$(curl -s https://checkip.amazonaws.com)"

aws ec2 create-key-pair --key-name sctf-test --key-type ed25519 --query KeyMaterial --output text > ~/.ssh/sctf-test.pem
chmod 400 ~/.ssh/sctf-test.pem

SG_ID="$(aws ec2 create-security-group --group-name sctf-test-api --description 'SCTF test API' --vpc-id "$VPC_ID" --query GroupId --output text)"
aws ec2 authorize-security-group-ingress --group-id "$SG_ID" --protocol tcp --port 80  --cidr 0.0.0.0/0
aws ec2 authorize-security-group-ingress --group-id "$SG_ID" --protocol tcp --port 443 --cidr 0.0.0.0/0
aws ec2 authorize-security-group-ingress --group-id "$SG_ID" --protocol tcp --port 22  --cidr "$MY_IP/32"
```

Solo 80 y 443 están abiertos al mundo (80 es necesario para el desafío ACME). SSH queda restringido a su IP; si su IP cambia, actualice la regla. PostgreSQL y la API (4001) **no** se publican.

## 4. Instancia EC2 e IP elástica

```bash
AMI_ID="$(aws ssm get-parameter \
  --name /aws/service/canonical/ubuntu/server/24.04/stable/current/arm64/hvm/ebs-gp3/ami-id \
  --query Parameter.Value --output text)"

INSTANCE_ID="$(aws ec2 run-instances \
  --image-id "$AMI_ID" --instance-type t4g.small --key-name sctf-test --security-group-ids "$SG_ID" \
  --block-device-mappings 'DeviceName=/dev/sda1,Ebs={VolumeSize=30,VolumeType=gp3,DeleteOnTermination=true}' \
  --metadata-options 'HttpTokens=required,HttpEndpoint=enabled' \
  --user-data file://scripts/aws/ec2-user-data.sh \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=sctf-test-api}]' \
  --query 'Instances[0].InstanceId' --output text)"
aws ec2 wait instance-running --instance-ids "$INSTANCE_ID"

ALLOC_ID="$(aws ec2 allocate-address --domain vpc --query AllocationId --output text)"
aws ec2 associate-address --instance-id "$INSTANCE_ID" --allocation-id "$ALLOC_ID"
ELASTIC_IP="$(aws ec2 describe-addresses --allocation-ids "$ALLOC_ID" --query 'Addresses[0].PublicIp' --output text)"
echo "$ELASTIC_IP"

ssh -i ~/.ssh/sctf-test.pem -o StrictHostKeyChecking=accept-new ubuntu@"$ELASTIC_IP" 'cloud-init status --wait && docker --version && docker compose version'
```

## 5. Desplegar la API (primera pasada)

```bash
bash scripts/aws/aws-prepare-env.sh "$ELASTIC_IP" "" <su-correo>     # genera .env.aws (secretos aleatorios, modo 600)
export SCTF_AWS_HOST=ubuntu@"$ELASTIC_IP" SCTF_AWS_SSH_KEY=~/.ssh/sctf-test.pem
bash scripts/aws/aws-deploy-api.sh                                   # árbol de trabajo; use --ref deploy/aws-test para solo lo confirmado
```

Resultado esperado: `GET https://<ip-con-guiones>.sslip.io/api/v1/health/ready` devuelve `status: "ok"` y `migrations: "current"`. Swagger en `/docs`. La primera construcción tarda varios minutos (2 GB de RAM + swap de 2 GB).

## 6. Crear la app en Amplify

1. Consola de AWS → región **us-east-2** → **AWS Amplify** → **Create new app** → **GitHub** → autorice → repositorio `samuelcuero/SCFT` → rama **`deploy/aws-test`**.
2. Marque **«My app is a monorepo»** e indique la ruta `apps/web`. Amplify detecta Next.js y usa **Hosting with SSR** (`WEB_COMPUTE`); debe leer el `amplify.yml` del repositorio.
3. En **Environment variables** agregue (la clave se obtiene con `grep '^MANAGEMENT_API_KEY=' .env.aws`):

| Variable | Valor |
|---|---|
| `AMPLIFY_MONOREPO_APP_ROOT` | `apps/web` |
| `SCTF_API_URL` | `https://<ip-con-guiones>.sslip.io/api/v1` |
| `MANAGEMENT_API_KEY` | el mismo valor que en `.env.aws` |
| `ALLOW_TEMP_MANAGEMENT_AUTH` | `true` |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | token de Mapbox (opcional; sin él el mapa muestra su alternativa) |

4. **Guardar y desplegar.** Si el primer build falla, revise el registro de la fase `preBuild`/`build` (Node 22, instalación pnpm con `node-linker=hoisted`).
5. **Basic Auth** (Hosting → Access control → Manage access → rama `deploy/aws-test` → *Restricted*, con usuario y contraseña), o por CLI:

```bash
APP_ID="$(aws amplify list-apps --query "apps[?name=='SCFT'].appId | [0]" --output text)"   # ajuste el nombre si es distinto
aws amplify update-branch --app-id "$APP_ID" --branch-name deploy/aws-test \
  --enable-basic-auth --basic-auth-credentials "$(printf '%s' 'usuario:contraseña-larga' | base64 -w0)"
```

6. Compruebe que la plataforma sea SSR y obtenga la URL:

```bash
aws amplify get-app --app-id "$APP_ID" --query 'app.{platform:platform,domain:defaultDomain}'   # platform = WEB_COMPUTE
WEB_URL="https://deploy-aws-test.$(aws amplify get-app --app-id "$APP_ID" --query app.defaultDomain --output text)"
```

## 7. Conectar API y web y ejecutar la prueba de humo

```bash
bash scripts/aws/aws-prepare-env.sh "$ELASTIC_IP" "$WEB_URL"         # actualiza WEB_ORIGIN, conserva los secretos
bash scripts/aws/aws-deploy-api.sh
SCTF_WEB_URL="$WEB_URL" SCTF_WEB_BASIC_AUTH='usuario:contraseña-larga' bash scripts/aws/aws-smoke.sh
```

La prueba de humo (`packages/database/scripts/smoke.ts`) valida los checksums de migraciones, `GET /health/ready`, `GET /vehicles` y las páginas `/`, `/vehicles`, `/drivers`, `/trips`, `/maintenance` y `/finance` de la web (con `SCTF_WEB_BASIC_AUTH` cuando la web está protegida).

Comprobaciones de exposición (deben **fallar**): `nc -vz -w 5 "$ELASTIC_IP" 5432` y `nc -vz -w 5 "$ELASTIC_IP" 4001`.

## 8. Lista de verificación funcional para los testers

1. Abrir la URL de Amplify (aparece el cuadro de Basic Auth); el tablero carga y el indicador de salud está en verde.
2. Crear vehículo, conductor y viaje; editarlos; revisar toasts y paneles.
3. Registrar gastos e ingresos de un viaje; revisar el resumen financiero y el cierre (ADR-010).
4. Mantenimiento: crear un plan y verificar que se generan alertas.
5. Telemetría: enviar posiciones con `curl` a `https://<ip-con-guiones>.sslip.io/api/v1/telemetry/positions` (JSON, cabecera `X-Device-Key` del dispositivo sembrado) y a `/api/v1/telemetry/osmand`; comprobar la última posición en la web y en el mapa.
6. Volver a desplegar (`git push` + `aws-deploy-api.sh`) y confirmar que los datos persisten.

## 9. Operación

```bash
ssh -i ~/.ssh/sctf-test.pem ubuntu@"$ELASTIC_IP"
cd ~/sctf/src
docker compose --env-file ~/sctf/.env.aws -f infrastructure/aws/docker-compose.aws.yml logs -f api      # logs
docker compose --env-file ~/sctf/.env.aws -f infrastructure/aws/docker-compose.aws.yml ps               # estado
docker compose --env-file ~/sctf/.env.aws -f infrastructure/aws/docker-compose.aws.yml down -v          # BORRA la base de datos y reinicia en limpio
```

- **Apagar/encender:** `aws ec2 stop-instances --instance-ids "$INSTANCE_ID"` / `start-instances`. Los contenedores tienen `restart: unless-stopped`; los datos persisten en el volumen.
- **Copia de seguridad puntual:** `docker exec sctf-aws-postgres pg_dump -U postgres -Fc sctf > sctf-$(date +%F).dump` desde la instancia, y descárguela con `scp`.
- **Fijar la imagen de TimescaleDB:** tras una primera ejecución correcta, ejecute `docker inspect --format '{{index .RepoDigests 0}}' timescale/timescaledb:latest-pg15` y escriba el resultado en `TIMESCALE_IMAGE` de `.env.aws`.
- **Rotar secretos:** borre las líneas `MANAGEMENT_API_KEY` y/o `POSTGRES_PASSWORD` de `.env.aws` y vuelva a ejecutar `aws-prepare-env.sh` (la contraseña de PostgreSQL solo cambia si se recrea el volumen); actualice la variable en Amplify y relance el build.
- **Si Let's Encrypt no emite el certificado** (límites de `sslip.io`): ponga una distribución de CloudFront delante de la instancia (origen HTTP:80 con el dominio `<ip-con-guiones>.sslip.io`) o use un dominio propio con un registro A al Elastic IP y `API_DOMAIN=<dominio>` en `.env.aws`.

## 10. Desmontaje completo

```bash
aws amplify delete-app --app-id "$APP_ID"
aws ec2 terminate-instances --instance-ids "$INSTANCE_ID" && aws ec2 wait instance-terminated --instance-ids "$INSTANCE_ID"
aws ec2 release-address --allocation-id "$ALLOC_ID"
aws ec2 delete-security-group --group-id "$SG_ID"
aws ec2 delete-key-pair --key-name sctf-test && rm -f ~/.ssh/sctf-test.pem
aws budgets delete-budget --account-id "$ACCOUNT_ID" --budget-name sctf-test-monthly
```

## Limitaciones conocidas

- Una sola VM: sin alta disponibilidad, sin parches automáticos ni copias de seguridad administradas.
- Autenticación temporal por clave de gestión; Basic Auth es la única barrera de acceso a la web. La API expone sus endpoints de telemetría públicamente (necesario para pruebas con teléfonos); `/vehicles` y similares exigen el `Bearer`.
- No sustituye los requisitos de ADR-012 para producción (autenticación real, RBAC, RPO/RTO comprobados).
