import { Check, XCircle, Cpu, Plug, Settings2, ShieldCheck, Users } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { Panel } from '@/components/design-system';
import { StatusPill } from '@/components/ui';

const users = [
  { name: 'Andrés Restrepo', email: 'andres.restrepo@sctf.co', role: 'Administrador', tone: 'bad' as const, active: true, access: 'Hace 5 min' },
  { name: 'Diana Cardona', email: 'diana.cardona@sctf.co', role: 'Operador', tone: 'info' as const, active: true, access: 'Hace 1 hora' },
  { name: 'Javier Delgado', email: 'javier.delgado@taller.co', role: 'Mecánico', tone: 'warn' as const, active: true, access: 'Ayer' },
  { name: 'Mauricio Gómez', email: 'm.gomez@trans.co', role: 'Conductor', tone: 'neutral' as const, active: true, access: 'Hace 3 días' },
  { name: 'Elena Pérez', email: 'elena.perez@sctf.co', role: 'Operador', tone: 'info' as const, active: false, access: 'Hace 2 semanas' },
];
const roles = ['Admin', 'Operador', 'Mecánico', 'Conductor'];
const permissions = [
  ['Dashboard', true, true, true, true], ['Viajes', true, true, false, true], ['Flota', true, true, true, false],
  ['Mantenimiento', true, false, true, false], ['Finanzas', true, false, false, false], ['Configuración', true, false, false, false],
] as const;

export default function SettingsPage() {
  return <>
    <PageHeader eyebrow="Administración" title="Configuración y seguridad" description="Directorio de usuarios, roles y permisos del sistema." actions={<span className="visual-only-tag"><ShieldCheck size={13} /> Vista visual · datos de muestra</span>} />
    <div className="settings-layout">
      <nav className="settings-nav panel" aria-label="Secciones de configuración">
        <a className="selected" href="#usuarios"><Users size={16} /> Usuarios</a><a href="#permisos"><ShieldCheck size={16} /> Roles y permisos</a><a href="#dispositivos"><Cpu size={16} /> Dispositivos IoT</a><a href="#integraciones"><Plug size={16} /> Integraciones</a><a href="#general"><Settings2 size={16} /> General</a>
      </nav>
      <div className="settings-content">
        <Panel title="Usuarios del sistema" icon={Users} action={<button type="button" className="primary-button" disabled>+ Nuevo usuario</button>}>
          <div className="settings-search"><input aria-label="Buscar usuario" placeholder="Buscar usuario…" readOnly /><span className="visual-only-tag">Acciones no disponibles en esta etapa</span></div>
          <div className="data-table-wrap"><table className="data-table settings-table"><thead><tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Estado</th><th>Último acceso</th><th>Acciones</th></tr></thead><tbody>{users.map((user) => <tr key={user.email}><td className="cell-primary">{user.name}</td><td>{user.email}</td><td><StatusPill tone={user.tone}>{user.role}</StatusPill></td><td><StatusPill tone={user.active ? 'good' : 'neutral'}>{user.active ? 'Activo' : 'Inactivo'}</StatusPill></td><td>{user.access}</td><td><span className="settings-action disabled">Editar</span><span className="settings-action danger disabled">Eliminar</span></td></tr>)}</tbody></table></div>
        </Panel>
        <Panel title="Matriz de permisos basada en roles (RBAC)" icon={ShieldCheck}>
          <div className="data-table-wrap"><table className="data-table permission-table"><thead><tr><th>Módulo / Recurso</th>{roles.map((role) => <th className="text-center" key={role}>{role}</th>)}</tr></thead><tbody>{permissions.map(([module, ...access]) => <tr key={module}><td className="cell-primary">{module}</td>{access.map((allowed, index) => <td className="text-center" key={`${module}-${roles[index]}`}>{allowed ? <Check size={16} className="permission-yes" aria-label="Permitido" /> : <XCircle size={16} className="permission-no" aria-label="No permitido" />}</td>)}</tr>)}</tbody></table></div>
        </Panel>
      </div>
    </div>
  </>;
}
