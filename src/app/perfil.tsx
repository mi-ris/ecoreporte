import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colores } from '@/constants/colores';
import { eliminarPerfil, guardarPerfil, leerPerfil, validarPerfil, type Perfil } from '@/storage/perfil';

const vacio: Perfil = { nombre: '', correo: '', barrio: '' };

export default function PerfilScreen() {
  const [perfil, setPerfil] = useState<Perfil>(vacio);
  const [errores, setErrores] = useState<Partial<Record<keyof Perfil, string>>>({});
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    void leerPerfil().then((guardado) => { if (activo && guardado) setPerfil(guardado); })
      .catch(() => { if (activo) setMensaje('No se pudo leer el perfil guardado'); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);

  const guardar = async () => {
    const validacion = validarPerfil(perfil);
    setErrores(validacion);
    setMensaje('');
    if (Object.keys(validacion).length) return;
    try {
      await guardarPerfil(perfil);
      const perfilLimpio = { nombre: perfil.nombre.trim(), correo: perfil.correo.trim(), barrio: perfil.barrio.trim() };
      setPerfil(perfilLimpio);
      setMensaje('Perfil guardado en el teléfono');
    } catch {
      setMensaje('No se pudo guardar el perfil. Inténtalo de nuevo.');
    }
  };

  const confirmarBorrado = () => {
    const borrar = async () => {
      await eliminarPerfil();
      setPerfil(vacio);
      setErrores({});
      setMensaje('Perfil eliminado');
    };
    if (Platform.OS === 'web') {
      if (globalThis.confirm('¿Quieres eliminar el perfil guardado?')) void borrar();
      return;
    }
    Alert.alert('Eliminar perfil', 'Se borrarán los datos guardados en este teléfono.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => void borrar() },
    ]);
  };

  if (cargando) return <View style={styles.center}><ActivityIndicator color={colores.primario} /></View>;
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <Text style={styles.heading}>Mi perfil</Text>
        <Text style={styles.subtitle}>Tus datos se guardan en este teléfono.</Text>
        <View style={styles.card}>
          <Campo label="Nombre" value={perfil.nombre} placeholder="Tu nombre" error={errores.nombre} onChange={(nombre) => setPerfil({ ...perfil, nombre })} />
          <Campo label="Correo electrónico" value={perfil.correo} placeholder="nombre@correo.com" keyboardType="email-address" error={errores.correo} onChange={(correo) => setPerfil({ ...perfil, correo })} />
          <Campo label="Barrio" value={perfil.barrio} placeholder="Tu barrio" error={errores.barrio} onChange={(barrio) => setPerfil({ ...perfil, barrio })} />
          {!!mensaje && <Text accessibilityRole="alert" style={[styles.message, mensaje.startsWith('No se pudo') && styles.error]}>{mensaje}</Text>}
          <Pressable accessibilityRole="button" onPress={() => void guardar()} style={styles.submit}><Text style={styles.submitText}>Guardar perfil</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={confirmarBorrado} style={styles.delete}><Text style={styles.deleteText}>Eliminar perfil</Text></Pressable>
        </View>
        {!!perfil.nombre && <Text style={styles.greeting}>¡Hola, {perfil.nombre}!</Text>}
      </View>
    </SafeAreaView>
  );
}

function Campo({ label, value, placeholder, error, onChange, keyboardType = 'default' }: {
  label: string; value: string; placeholder: string; error?: string;
  onChange: (value: string) => void; keyboardType?: 'default' | 'email-address';
}) {
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput accessibilityLabel={label} style={styles.input} value={value} onChangeText={onChange} placeholder={placeholder} autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'} keyboardType={keyboardType} />
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colores.fondo },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colores.fondo },
  content: { width: '100%', maxWidth: 650, alignSelf: 'center', padding: 20 },
  heading: { fontSize: 27, color: colores.texto, fontWeight: '800', marginTop: 8 },
  subtitle: { fontSize: 15, color: colores.textoSecundario, marginTop: 5, marginBottom: 18 },
  card: { backgroundColor: colores.superficie, borderRadius: 18, padding: 18, gap: 14 },
  field: { gap: 6 },
  label: { color: colores.texto, fontWeight: '700' },
  input: { backgroundColor: colores.blanco, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, borderWidth: 1, borderColor: colores.superficieSeleccionada, color: colores.texto },
  error: { color: colores.error, fontWeight: '600' },
  message: { color: colores.exito, fontWeight: '700' },
  submit: { backgroundColor: colores.primario, borderRadius: 12, padding: 14, alignItems: 'center' },
  submitText: { color: colores.blanco, fontSize: 16, fontWeight: '800' },
  delete: { padding: 12, alignItems: 'center' },
  deleteText: { color: colores.error, fontWeight: '700' },
  greeting: { color: colores.primario, fontWeight: '800', fontSize: 20, marginTop: 20 },
});
