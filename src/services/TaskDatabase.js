import SQLite from 'react-native-sqlite-storage';

// Configuração do SQLite
const databaseName = 'TodoApp.db';
const databaseVersion = '1.0';
const databaseDisplayName = 'Todo App Database';
const databaseSize = 200000;

// Abrir conexão com o banco
const db = SQLite.openDatabase(
  {
    name: databaseName,
    location: 'default',
  },
  () => {
    console.log('Database opened successfully');
  },
  error => {
    console.log('Database error: ', error);
  }
);

// Inicializar o banco de dados
export const initDatabase = () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS tasks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          completed INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );`,
        [],
        () => {
          console.log('Table created successfully');
          resolve();
        },
        (_, error) => {
          console.log('Error creating table: ', error);
          reject(error);
        }
      );
    });
  });
};

// Buscar todas as tarefas
export const getAllTasks = () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM tasks ORDER BY created_at DESC;',
        [],
        (_, results) => {
          const tasks = [];
          for (let i = 0; i < results.rows.length; i++) {
            tasks.push(results.rows.item(i));
          }
          resolve(tasks);
        },
        (_, error) => {
          reject(error);
        }
      );
    });
  });
};

// Adicionar nova tarefa
export const addTask = (title) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'INSERT INTO tasks (title, completed) VALUES (?, ?);',
        [title, 0],
        (_, results) => {
          resolve(results.insertId);
        },
        (_, error) => {
          reject(error);
        }
      );
    });
  });
};

// Atualizar status da tarefa (completada/não completada)
export const updateTaskStatus = (id, completed) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'UPDATE tasks SET completed = ? WHERE id = ?;',
        [completed ? 1 : 0, id],
        (_, results) => {
          resolve(results.rowsAffected);
        },
        (_, error) => {
          reject(error);
        }
      );
    });
  });
};

// Deletar tarefa
export const deleteTask = (id) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'DELETE FROM tasks WHERE id = ?;',
        [id],
        (_, results) => {
          resolve(results.rowsAffected);
        },
        (_, error) => {
          reject(error);
        }
      );
    });
  });
};

export default db;