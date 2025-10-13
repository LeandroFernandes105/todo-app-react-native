import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';


import { migrateDB } from '@/lib/db';


export default function RootLayout() {
  
 
  const screenOptions = {
    headerShown: false, 
  };

  return (
    
    <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
            
            <SQLiteProvider 
                databaseName="todos.db" 
                onInit={migrateDB} 
            >
             
                <Stack screenOptions={screenOptions} />
            </SQLiteProvider>
        </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
