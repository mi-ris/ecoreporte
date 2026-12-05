import { useCallback } from 'react';
import { Tabs } from 'expo-router';
import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { DATABASE_NAME, initializeDatabase } from '@/db/database';

function AppNavigator() {
  return (
    <Tabs screenOptions={{ headerShown: true, tabBarActiveTintColor: '#208AEF' }}>
      <Tabs.Screen name="index" options={{ title: 'Reportes', tabBarLabel: 'Reportes' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Mi perfil', tabBarLabel: 'Mi perfil' }} />
      <Tabs.Screen name="explore" options={{ href: null }} />
    </Tabs>
  );
}

export default function RootLayout() {
  const onInit = useCallback(async (db: SQLiteDatabase) => {
    try {
      await initializeDatabase(db);
    } catch (cause) {
      console.error('[EcoReporte][SQLite] SQLiteProvider no pudo inicializar la base:', cause);
      throw cause;
    }
  }, []);
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={onInit}>
      <AppNavigator />
    </SQLiteProvider>
  );
}
