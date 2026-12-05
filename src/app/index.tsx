import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { categorias, colores, type CategoriaReporte } from '@/constants/colores';
import ReporteItem from '@/components/ReporteItem';
import { cambiarEstadoReporte, contarReportes, crearReporte, eliminarReporte, listarReportes, validarReporte, type Reporte } from '@/db/reportes';
import { leerPerfil } from '@/storage/perfil';

export default function ReportesScreen() {
  const db = useSQLiteContext();
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [barrio, setBarrio] = useState('');
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState<CategoriaReporte | null>(null);
  const [error, setError] = useState('');
  const [conteo, setConteo] = useState({ total: 0, pendientes: 0 });
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const cargaEnCurso = useRef(false);
  const envioEnCurso = useRef(false);

  const cargar = useCallback(async () => {
    if (cargaEnCurso.current) return;
    cargaEnCurso.current = true;
    setCargando(true);
    try {
      // The web SQLite worker handles each message asynchronously. Serialize
      // statements on its shared connection instead of launching them with Promise.all.
      const items = await listarReportes(db);
      const totals = await contarReportes(db);
      const perfil = await leerPerfil();
      setReportes(items);
      setConteo(totals);
      if (perfil?.barrio) setBarrio(perfil.barrio);
    } catch (cause) {
      console.error('[EcoReporte][SQLite] Error al cargar reportes o contador:', cause);
      setError('No se pudieron cargar los reportes. Inténtalo de nuevo.');
    } finally {
      setCargando(false);
      cargaEnCurso.current = false;
    }
  }, [db]);

  useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));

  const enviar = async () => {
    if (cargando || envioEnCurso.current) return;
    const validation = validarReporte(titulo, categoria ?? '', barrio);
    if (validation) { setError(validation); return; }
    envioEnCurso.current = true;
    setGuardando(true);
    try {
      await crearReporte(db, { titulo, categoria: categoria!, barrio });
      setTitulo('');
      setCategoria(null);
      setError('');
      await cargar();
    } catch (cause) {
      console.error('[EcoReporte][SQLite] Error al registrar el reporte:', cause);
      setError('No se pudo registrar el reporte. Inténtalo de nuevo.');
    } finally {
      envioEnCurso.current = false;
      setGuardando(false);
    }
  };

  const actualizarEstado = async (item: Reporte) => {
    await cambiarEstadoReporte(db, item.id, !item.resuelto);
    await cargar();
  };

  const borrar = async (item: Reporte) => {
    await eliminarReporte(db, item.id);
    await cargar();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={reportes}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <>
            <Text style={styles.heading}>Reportes ciudadanos</Text>
            <Text style={styles.subtitle}>Cuéntanos qué ocurre en tu comunidad.</Text>
            <View style={styles.card}>
              <Text style={styles.label}>Título del reporte</Text>
              <TextInput accessibilityLabel="Título del reporte" style={styles.input} value={titulo} onChangeText={setTitulo} placeholder="Ej. Basura acumulada en la esquina" maxLength={240} />
              <Text style={styles.label}>Categoría</Text>
              <View style={styles.chips}>
                {categorias.map((item) => (
                  <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: categoria === item.id }} onPress={() => { setCategoria(item.id); setError(''); }} style={[styles.chip, categoria === item.id && styles.chipSelected]}>
                    <Text style={[styles.chipText, categoria === item.id && styles.chipTextSelected]}>{item.icono} {item.nombre}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.label}>Barrio</Text>
              <TextInput accessibilityLabel="Barrio" style={styles.input} value={barrio} onChangeText={setBarrio} placeholder="Tu barrio" maxLength={100} />
              {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
              <Pressable accessibilityRole="button" disabled={cargando || guardando} onPress={() => void enviar()} style={styles.submit}><Text style={styles.submitText}>Registrar reporte</Text></Pressable>
            </View>
            <View style={styles.summary}>
              <Text style={styles.summaryTitle}>Reportes</Text>
              <Text style={styles.summaryText}>{conteo.total} reportes · {conteo.pendientes} pendientes</Text>
            </View>
            {cargando && <ActivityIndicator color={colores.primario} style={styles.loading} />}
          </>
        }
        renderItem={({ item }) => <ReporteItem reporte={item} onToggle={() => void actualizarEstado(item)} onDelete={() => void borrar(item)} />}
        ListEmptyComponent={!cargando ? <Text style={styles.empty}>Aún no hay reportes. El primero puede ayudar a tu comunidad.</Text> : undefined}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colores.fondo },
  content: { padding: 18, paddingBottom: 36, maxWidth: 760, width: '100%', alignSelf: 'center' },
  heading: { color: colores.texto, fontSize: 27, fontWeight: '800', marginTop: 8 },
  subtitle: { color: colores.textoSecundario, fontSize: 15, marginTop: 5, marginBottom: 18 },
  card: { backgroundColor: colores.superficie, borderRadius: 18, padding: 16, gap: 9 },
  label: { color: colores.texto, fontWeight: '700', marginTop: 5 },
  input: { backgroundColor: colores.blanco, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, color: colores.texto, borderWidth: 1, borderColor: colores.superficieSeleccionada },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderColor: colores.textoSecundario, borderWidth: 1, borderRadius: 22, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: colores.blanco },
  chipSelected: { backgroundColor: colores.primario, borderColor: colores.primario },
  chipText: { color: colores.texto, fontWeight: '600' },
  chipTextSelected: { color: colores.blanco },
  error: { color: colores.error, fontWeight: '600', marginTop: 3 },
  submit: { alignItems: 'center', backgroundColor: colores.primario, borderRadius: 12, paddingVertical: 14, marginTop: 3 },
  submitText: { color: colores.blanco, fontSize: 16, fontWeight: '800' },
  summary: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 22, marginBottom: 10 },
  summaryTitle: { color: colores.texto, fontSize: 20, fontWeight: '800' },
  summaryText: { color: colores.textoSecundario, fontWeight: '600' },
  loading: { marginVertical: 18 },
  empty: { color: colores.textoSecundario, backgroundColor: colores.superficie, borderRadius: 14, padding: 18, textAlign: 'center', lineHeight: 22 },
});
