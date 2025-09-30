import { useEffect, useState } from 'react';
import { Alert, FlatList, Keyboard, StyleSheet, View } from 'react-native';
import AddTodo from './src/components/AddTodo';
import Header from './src/components/Header';
import TodoItem from './src/components/TodoItem';

import { addTask, deleteTask, getTasks, initDB, updateTaskStatus } from './src/database/sqlite';

export default function App() {
  const [todos, setTodos] = useState([]);

  useEffect(() => {
    initDB(); 
    fetchTasks(); 
  }, []);

  const fetchTasks = () => {
    getTasks((loadedTasks) => {
      // Converter o valor completed de número para booleano
      const formattedTasks = loadedTasks.map(task => ({
        ...task,
        completed: task.completed === 1 // Converte 1/0 para true/false
      }));
      setTodos(formattedTasks);
    });
  };

  const pressHandler = (id) => {
    Alert.alert(
      "Remover Tarefa",
      "Tem certeza que deseja remover esta tarefa?",
      [
        {
          text: "Cancelar",
          style: "cancel"
        },
        {
          text: "Remover",
          onPress: () => {
            deleteTask(id, (rowsAffected) => {
              if (rowsAffected > 0) {
                // Atualizar estado local após remoção bem-sucedida
                setTodos((prevTodos) => prevTodos.filter((todo) => todo.id !== id));
              } else {
                console.log("Erro ao remover tarefa do DB ou tarefa não encontrada.");
              }
            });
          }
        }
      ],
      { cancelable: true }
    );
  };

  const toggleTask = (id) => {
    setTodos((prevTodos) => {
      const updatedTodos = prevTodos.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      );

      const taskToUpdate = updatedTodos.find(todo => todo.id === id);
      if (taskToUpdate) {
        // Atualizar no SQLite - converter boolean para número (1/0)
        updateTaskStatus(taskToUpdate.id, taskToUpdate.completed, (rowsAffected) => {
          if (rowsAffected === 0) {
            console.log("Erro ao atualizar status da tarefa no DB ou tarefa não encontrada.");
            // Reverter a mudança no estado local em caso de erro
            fetchTasks(); // Recarregar do banco para garantir consistência
          }
        });
      }
      return updatedTodos; 
    });
  };

  const submitHandler = (text) => {
    if (text.length > 3) {
      addTask(text, (insertedId) => {
        if (insertedId) {
          // Adicionar ao estado local após inserção bem-sucedida
          setTodos((prevTodos) => [
            { description: text, id: insertedId, completed: false },
            ...prevTodos, 
          ]);
          Keyboard.dismiss();
        } else {
          console.log("Erro ao adicionar tarefa ao DB (insertId não retornado).");
        }
      });
    } else {
      Alert.alert('Alerta', 'Tasks must be over 3 chars long', [
        { text: 'Understood', onPress: () => console.log('Alert: task too short') },
      ]);
    }
  };

  return (
    <View style={styles.container}>
      <Header />
      <View style={styles.content}>
        <AddTodo submitHandler={submitHandler} />
        <View style={styles.list}>
          <FlatList
            data={todos}
            keyExtractor={(item) => item.id ? item.id.toString() : Math.random().toString()}
            renderItem={({ item }) => (
              <TodoItem item={item} pressHandler={pressHandler} toggleTask={toggleTask} />
            )}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    padding: 40,
    flex: 1,
  },
  list: {
    flex: 1,
    marginTop: 20,
  },
});