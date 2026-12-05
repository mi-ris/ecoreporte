import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { categorias, colores } from '@/constants/colores';
import type { Reporte } from '@/db/reportes';

export default function ReporteItem({ reporte, onToggle, onDelete }: {
  reporte: Reporte; onToggle: () => void; onDelete: () => void;
}) {
  const categoria = categorias.find((item) => item.id === reporte.categoria);
  const confirmar = () => {
    if (Platform.OS === 'web') {
      if (globalThis.confirm(`¿Eliminar el reporte “${reporte.titulo}”?`)) onDelete();
      return;
    }
    Alert.alert('Eliminar reporte', `¿Quieres eliminar “${reporte.titulo}”?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: onDelete },
    ]);
  };

  return (
    <View style={[styles.card, reporte.resuelto && styles.resolved]}>
      <Text style={styles.icon}>{categoria?.icono ?? '📍'}</Text>
      <View style={styles.body}>
        <Text style={[styles.title, reporte.resuelto && styles.struck]}>{reporte.titulo}</Text>
        <Text style={styles.meta}>{categoria?.nombre ?? 'Otro'} · {reporte.barrio}</Text>
        <Text style={styles.status}>{reporte.resuelto ? 'Resuelto' : 'Pendiente'}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={reporte.resuelto ? 'Marcar pendiente' : 'Marcar resuelto'} onPress={onToggle} style={[styles.action, styles.done]}><Text style={styles.doneText}>✓</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Eliminar reporte" onPress={confirmar} style={[styles.action, styles.remove]}><Text style={styles.removeText}>✕</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colores.blanco, borderRadius: 14, padding: 13, marginBottom: 10, borderWidth: 1, borderColor: colores.superficieSeleccionada, gap: 9 },
  resolved: { backgroundColor: colores.superficie },
  icon: { fontSize: 24, width: 32, textAlign: 'center' },
  body: { flex: 1, gap: 4 },
  title: { color: colores.texto, fontWeight: '700', fontSize: 16 },
  struck: { textDecorationLine: 'line-through', color: colores.textoSecundario },
  meta: { color: colores.textoSecundario, fontSize: 13 },
  status: { color: colores.exito, fontSize: 12, fontWeight: '700' },
  action: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  done: { backgroundColor: '#E8F5E9' },
  doneText: { color: colores.exito, fontSize: 20, fontWeight: '900' },
  remove: { backgroundColor: '#FDECEC' },
  removeText: { color: colores.error, fontSize: 18, fontWeight: '800' },
});
