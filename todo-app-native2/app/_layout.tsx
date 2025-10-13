import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Presume-se que o arquivo de migração do banco de dados está em lib/db.ts
import { migrateDB } from '@/lib/db';

// Esta é a função principal de Layout no Expo Router
export default function RootLayout() {
  
  // Opções de tela para o cabeçalho
  const screenOptions = {
    headerShown: false, // Ocultamos o cabeçalho padrão para usar nosso próprio design
  };

  return (
    // 1. GestureHandlerRootView: Essencial para que o componente Swipeable funcione
    <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
            {/* 2. SQLiteProvider: Inicializa e conecta a aplicação ao banco de dados */}
            <SQLiteProvider 
                databaseName="todos.db" 
                onInit={migrateDB} // Executa a função de migração/inicialização do DB
            >
                {/* 3. Stack: Gerencia as rotas da sua aplicação */}
                <Stack screenOptions={screenOptions} />
            </SQLiteProvider>
        </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
