import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as Traccar from 'react-native-traccar-client-sdk';
import { DeviceApiError, getCurrentDevice, type CurrentDevice } from './src/device-api';
import { clearCredential, loadCredential, saveCredential } from './src/credential-store';
import { buildTrackerConfig, redactDiagnostic } from './src/tracker-config';

type TrackerState = 'loading' | 'active' | 'stopped' | 'blocked' | 'error';

function messageFrom(error: unknown) {
  if (error instanceof DeviceApiError) return error.message;
  return error instanceof Error ? error.message : 'No fue posible completar la operación.';
}

function TrackerApp() {
  const [credential, setCredential] = useState<string | null>(null);
  const credentialRef = useRef<string | null>(null);
  const [enrollmentKey, setEnrollmentKey] = useState('');
  const [device, setDevice] = useState<CurrentDevice | null>(null);
  const [trackerState, setTrackerState] = useState<TrackerState>('loading');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<Traccar.LogEntry[]>([]);

  const refreshLogs = useCallback(async (key = credentialRef.current) => {
    if (!key) return;
    const entries = await Traccar.getLogs();
    setLogs(entries.slice(-12).map(entry => ({ ...entry, message: redactDiagnostic(entry.message, key) })));
  }, []);

  const configure = useCallback(async (key: string, current: CurrentDevice) => {
    if (!current.vehicle) {
      if (await Traccar.isTracking()) await Traccar.stop();
      setTrackerState('blocked');
      return;
    }
    const config = buildTrackerConfig(key, current.telemetry);
    await Traccar.init(config);
    await Traccar.setConfig(config);
    if (!(await Traccar.isTracking())) await Traccar.start();
    setTrackerState((await Traccar.isTracking()) ? 'active' : 'stopped');
    await refreshLogs(key);
  }, [refreshLogs]);

  const validateAndConfigure = useCallback(async (key: string) => {
    const current = await getCurrentDevice(key);
    setDevice(current);
    await configure(key, current);
  }, [configure]);

  const bootstrap = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const stored = await loadCredential();
      credentialRef.current = stored;
      setCredential(stored);
      if (!stored) {
        setTrackerState('stopped');
        return;
      }
      await validateAndConfigure(stored);
    } catch (caught) {
      if (caught instanceof DeviceApiError && caught.status === 401) {
        await clearCredential();
        credentialRef.current = null;
        setCredential(null);
        setDevice(null);
      }
      setTrackerState('error');
      setError(messageFrom(caught));
    } finally {
      setBusy(false);
    }
  }, [validateAndConfigure]);

  useEffect(() => { bootstrap().catch(caught => setError(messageFrom(caught))); }, [bootstrap]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active' && credentialRef.current) bootstrap().catch(caught => setError(messageFrom(caught)));
    });
    return () => subscription.remove();
  }, [bootstrap]);

  const enroll = async () => {
    const key = enrollmentKey.trim();
    if (!key) { setError('Ingrese la clave entregada durante el aprovisionamiento.'); return; }
    setBusy(true);
    setError(null);
    try {
      const current = await getCurrentDevice(key);
      await saveCredential(key);
      credentialRef.current = key;
      setCredential(key);
      setEnrollmentKey('');
      setDevice(current);
      await configure(key, current);
    } catch (caught) {
      setTrackerState('error');
      setError(messageFrom(caught));
    } finally { setBusy(false); }
  };

  const forget = async () => {
    setBusy(true);
    try {
      if (await Traccar.isTracking()) await Traccar.stop();
      await clearCredential();
      credentialRef.current = null;
      setCredential(null);
      setDevice(null);
      setLogs([]);
      setTrackerState('stopped');
      setError(null);
    } catch (caught) { setError(messageFrom(caught)); }
    finally { setBusy(false); }
  };

  const requestPosition = async () => {
    setBusy(true);
    setError(null);
    try {
      const uploaded = await Traccar.requestPosition();
      if (!uploaded) setError('El SDK no pudo obtener o enviar la posición solicitada.');
      await refreshLogs();
      if (credentialRef.current) setDevice(await getCurrentDevice(credentialRef.current));
    } catch (caught) {
      setError(`Revise los permisos de ubicación: ${messageFrom(caught)}`);
    } finally { setBusy(false); }
  };

  if (!credential) {
    return <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Brand />
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>ENROLAMIENTO SEGURO</Text>
        <Text style={styles.title}>Conecta este teléfono a SCTF</Text>
        <Text style={styles.copy}>Ingresa la clave de dispositivo una sola vez. Se guardará mediante Android Keystore y no se mostrará de nuevo.</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Clave de dispositivo</Text>
        <TextInput accessibilityLabel="Clave de dispositivo" autoCapitalize="none" autoCorrect={false} onChangeText={setEnrollmentKey} placeholder="sctf_…" placeholderTextColor="#64748b" secureTextEntry style={styles.input} value={enrollmentKey} />
        {error ? <ErrorNotice message={error} /> : null}
        <ActionButton disabled={busy} label="Validar y activar" onPress={enroll} />
      </View>
      <Text style={styles.footnote}>La asociación con un vehículo se administra desde la aplicación web.</Text>
    </ScrollView>;
  }

  return <ScrollView contentContainerStyle={styles.content}>
    <Brand />
    <View style={styles.hero}>
      <View style={styles.statusRow}>
        <View style={[styles.dot, trackerState === 'active' ? styles.dotActive : styles.dotWarning]} />
        <Text style={styles.eyebrow}>{trackerState === 'active' ? 'RASTREO ACTIVO' : trackerState === 'blocked' ? 'ESPERANDO ASIGNACIÓN' : 'REVISAR RASTREO'}</Text>
      </View>
      <Text style={styles.title}>{device?.vehicle?.placa ?? 'Sin vehículo asignado'}</Text>
      <Text style={styles.copy}>{device?.vehicle ? `${device.vehicle.marca} ${device.vehicle.modelo}` : 'SCTF no iniciará el GPS hasta que este dispositivo tenga un vehículo asociado.'}</Text>
    </View>
    {error ? <ErrorNotice message={error} /> : null}
    {busy ? <ActivityIndicator color="#38bdf8" style={styles.loader} /> : null}
    <View style={styles.metrics}>
      <Metric label="Dispositivo" value={device?.serie ?? '—'} />
      <Metric label="Último contacto" value={device?.lastSeenAt ? new Date(device.lastSeenAt).toLocaleString() : 'Nunca'} />
      <Metric label="Intervalo nominal" value={`${device?.telemetry.intervalSeconds ?? 30} s`} />
      <Metric label="Precisión" value={device?.telemetry.accuracy ?? 'HIGH'} />
    </View>
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Diagnóstico</Text>
      <Text style={styles.copy}>Si Android bloquea el rastreo, permite ubicación precisa “todo el tiempo” y excluye SCTF del ahorro de batería.</Text>
      <View style={styles.actions}>
        <SmallButton disabled={busy || !device?.vehicle} label="Solicitar posición" onPress={requestPosition} />
        <SmallButton disabled={busy} label="Actualizar estado" onPress={bootstrap} />
        <SmallButton disabled={busy} label="Actualizar logs" onPress={() => { refreshLogs().catch(caught => setError(messageFrom(caught))); }} />
      </View>
    </View>
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Actividad reciente del SDK</Text>
      {logs.length === 0 ? <Text style={styles.muted}>Aún no hay diagnósticos disponibles.</Text> : logs.map((entry, index) =>
        <View key={`${entry.time}-${index}`} style={styles.logRow}><Text style={styles.logTime}>{new Date(entry.time).toLocaleTimeString()}</Text><Text style={styles.logText}>{entry.message}</Text></View>)}
    </View>
    <Pressable accessibilityRole="button" disabled={busy} onPress={forget} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Eliminar enrolamiento de este teléfono</Text></Pressable>
  </ScrollView>;
}

function Brand() { return <View style={styles.brand}><View style={styles.brandMark}><Text style={styles.brandLetter}>S</Text></View><View><Text style={styles.brandName}>SCTF TRACKER</Text><Text style={styles.brandSub}>TELEMETRÍA DE FLOTA</Text></View></View>; }
function ErrorNotice({ message }: { message: string }) { return <View accessibilityRole="alert" style={styles.error}><Text style={styles.errorTitle}>ATENCIÓN</Text><Text style={styles.errorText}>{message}</Text></View>; }
function Metric({ label, value }: { label: string; value: string }) { return <View style={styles.metric}><Text style={styles.metricLabel}>{label}</Text><Text numberOfLines={2} style={styles.metricValue}>{value}</Text></View>; }
function ActionButton({ disabled, label, onPress }: { disabled: boolean; label: string; onPress: () => void }) { return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.primaryButton, disabled && styles.disabled]}><Text style={styles.primaryButtonText}>{label}</Text></Pressable>; }
function SmallButton({ disabled, label, onPress }: { disabled: boolean; label: string; onPress: () => void }) { return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.smallButton, disabled && styles.disabled]}><Text style={styles.smallButtonText}>{label}</Text></Pressable>; }

export default function App() { return <SafeAreaProvider><StatusBar barStyle="light-content" backgroundColor="#07111f" /><SafeAreaView style={styles.safe}><TrackerApp /></SafeAreaView></SafeAreaProvider>; }

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#07111f' }, content: { flexGrow: 1, padding: 20, paddingBottom: 40, gap: 18 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 6 }, brandMark: { width: 42, height: 42, borderRadius: 8, backgroundColor: '#0ea5e9', alignItems: 'center', justifyContent: 'center' }, brandLetter: { color: '#07111f', fontSize: 24, fontWeight: '900' }, brandName: { color: '#f8fafc', fontSize: 16, fontWeight: '900', letterSpacing: 1.5 }, brandSub: { color: '#64748b', fontSize: 9, fontWeight: '700', letterSpacing: 1.8 },
  hero: { paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: '#17304a' }, statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, dot: { width: 8, height: 8, borderRadius: 4 }, dotActive: { backgroundColor: '#34d399' }, dotWarning: { backgroundColor: '#fbbf24' }, eyebrow: { color: '#38bdf8', fontSize: 11, fontWeight: '900', letterSpacing: 1.8 }, title: { color: '#f8fafc', fontSize: 32, lineHeight: 38, fontWeight: '900', marginTop: 8 }, copy: { color: '#a8b6c8', fontSize: 15, lineHeight: 22, marginTop: 8 },
  card: { backgroundColor: '#0d1c2d', borderWidth: 1, borderColor: '#17304a', borderRadius: 12, padding: 17, gap: 13 }, label: { color: '#cbd5e1', fontSize: 12, fontWeight: '800', letterSpacing: 0.8 }, input: { height: 52, borderWidth: 1, borderColor: '#29445f', borderRadius: 8, paddingHorizontal: 14, color: '#f8fafc', backgroundColor: '#071522', fontSize: 16 }, primaryButton: { height: 52, backgroundColor: '#0ea5e9', borderRadius: 8, alignItems: 'center', justifyContent: 'center' }, primaryButtonText: { color: '#04101b', fontWeight: '900', fontSize: 15 }, disabled: { opacity: 0.45 }, footnote: { color: '#64748b', textAlign: 'center', lineHeight: 19, fontSize: 12 },
  error: { borderLeftWidth: 3, borderLeftColor: '#fb7185', backgroundColor: '#2a1621', padding: 13, gap: 4 }, errorTitle: { color: '#fb7185', fontWeight: '900', letterSpacing: 1.3, fontSize: 10 }, errorText: { color: '#fecdd3', lineHeight: 19 }, loader: { marginVertical: 4 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, metric: { width: '48%', minHeight: 88, padding: 13, backgroundColor: '#0a1827', borderTopWidth: 2, borderTopColor: '#0ea5e9' }, metricLabel: { color: '#64748b', fontSize: 10, fontWeight: '800', letterSpacing: 0.9, textTransform: 'uppercase' }, metricValue: { color: '#e2e8f0', fontSize: 15, fontWeight: '800', marginTop: 8 }, sectionTitle: { color: '#f8fafc', fontWeight: '900', fontSize: 17 }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, smallButton: { borderWidth: 1, borderColor: '#256b94', backgroundColor: '#0b2638', borderRadius: 7, paddingHorizontal: 12, paddingVertical: 11 }, smallButtonText: { color: '#7dd3fc', fontSize: 12, fontWeight: '800' }, muted: { color: '#64748b', fontSize: 13 }, logRow: { flexDirection: 'row', gap: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#17304a' }, logTime: { width: 68, color: '#64748b', fontSize: 11, fontVariant: ['tabular-nums'] }, logText: { flex: 1, color: '#b7c5d6', fontSize: 12, lineHeight: 17 }, secondaryButton: { padding: 14, alignItems: 'center' }, secondaryButtonText: { color: '#94a3b8', fontSize: 13, textDecorationLine: 'underline' },
});
