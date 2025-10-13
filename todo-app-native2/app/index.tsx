import React, { useEffect, useState } from "react";
import {
  Animated, Dimensions,
  Keyboard,
  StyleSheet, Text, TextInput,
  TextStyle,
  TouchableOpacity, View,
  ViewStyle,
} from "react-native";
import {
  FlatList,
  RectButton,
  Swipeable
} from "react-native-gesture-handler";

// Importações de banco de dados e tipos (preservadas)
import { createTodo, getAllTodos, getDBVersion, getSQLiteVersion, updateTodoStatus } from "@/lib/db";
import { TodoItem, uuid } from "@/lib/types";
import { useSQLiteContext } from "expo-sqlite";

// Dimensões da tela para calcular a área de swipe
const { width } = Dimensions.get('window');

// --- Tipagem de Props ---

interface ListItemProps {
    todoItem: TodoItem; 
    toggleTodo: (id: uuid) => void;
}

interface FilterProps {
    selectedValue: FilterOptions; 
    setFilter: (value: FilterOptions) => void;
}

interface AddTodoProps {
    addTodoHandler: (text: string) => void;
}

// --- Componente ListItem (Refatorado para usar Swipeable) ---

function ListItem({ todoItem, toggleTodo }: ListItemProps) {

    // Função que dispara a alteração de status da tarefa no banco de dados
    const handleToggle = (id: uuid) => {
        toggleTodo(id);
    };

    // Renderiza o botão que aparece durante o deslize (swipe)
    const renderRightActions = (progress: Animated.AnimatedInterpolation<number>, dragX: Animated.AnimatedInterpolation<number>) => {
        
        // Define o texto e a cor da ação com base no estado atual da tarefa
        const actionText = todoItem.done ? 'PENDENTE' : 'CONCLUIR';
        const actionColor = todoItem.done ? '#D62828' : '#0F7D00'; // Vermelho (Pend.) ou Verde Escuro (Conc.)

        const actionWidth = width * 0.4;
        
        // Animação para a escala do texto
        const scale = dragX.interpolate({
            inputRange: [-actionWidth, 0],
            outputRange: [1, 0],
            extrapolate: 'clamp',
        });

        // O RectButton é o componente de fundo da ação de swipe
        return (
            <RectButton 
                // Casting de tipo é necessário aqui
                style={[listStyles(width).rightAction, { backgroundColor: actionColor } as ViewStyle]} 
                onPress={() => handleToggle(todoItem.id)}
            >
                <Animated.Text 
                    // CORREÇÃO: Usando casting duplo (as unknown as TextStyle) para resolver a incompatibilidade entre estilos estáticos e animados.
                    style={[
                        listStyles(width).actionText, 
                        { transform: [{ scale }] }
                    ] as unknown as TextStyle}
                >
                    {actionText}
                </Animated.Text>
            </RectButton>
        );
    };

    // Renderização do conteúdo visível do item da lista
    const renderContent = () => (
        <View style={listStyles(width).itemContainer}>
            <Text 
                numberOfLines={1}
                ellipsizeMode="tail"
                style={todoItem.done ? listStyles(width).itemDoneText : listStyles(width).itemText}>
                {todoItem.text}
            </Text>
        </View>
    );

    return (
        <Swipeable 
            renderRightActions={renderRightActions}
            onSwipeableOpen={(direction) => {
                // Dispara a lógica de toggle (Abordagem 1)
                if (direction === 'right' || direction === 'left') {
                    handleToggle(todoItem.id);
                }
            }}
            overshootRight={false}
            rightThreshold={width * 0.3} 
        >
            {renderContent()}
        </Swipeable>
    );
}

// --- Componente TodosFilter (Estilizado conforme o design) ---

enum FilterOptions {
    All = "all",
    Pending = "pending",
    Done = "done"
}

// Função utilitária para retornar os estilos corretos com base no filtro selecionado
function getButtonStyles(option: FilterOptions, selectedValue: FilterOptions): { base: (ViewStyle | TextStyle)[], labelBase: (ViewStyle | TextStyle)[] } {
    const isSelected = selectedValue === option;
    
    // Inicializando com a tipagem correta
    let base: (ViewStyle | TextStyle)[] = [filterStyles.button];
    let labelBase: (ViewStyle | TextStyle)[] = [filterStyles.label];

    switch (option) {
        case FilterOptions.All:
            base.push(isSelected ? filterStyles.buttonAllSelected : filterStyles.buttonAll);
            labelBase.push(isSelected ? filterStyles.buttonAllSelectedLabel : filterStyles.buttonAllLabel);
            break;
        case FilterOptions.Pending:
            base.push(isSelected ? filterStyles.buttonPendingSelected : filterStyles.buttonPending);
            labelBase.push(isSelected ? filterStyles.buttonPendingSelectedLabel : filterStyles.buttonPendingLabel);
            break;
        case FilterOptions.Done:
            base.push(isSelected ? filterStyles.buttonDoneSelected : filterStyles.buttonDone);
            labelBase.push(isSelected ? filterStyles.buttonDoneSelectedLabel : filterStyles.buttonDoneLabel);
            break;
    }

    return { base, labelBase };
}

function TodosFilter({ selectedValue, setFilter }: FilterProps) {
    
    return (
        <View style={filterStyles.filterMenu}>
            <TouchableOpacity 
                // Usando o casting 'as ViewStyle[]' para resolver o erro de tipagem TS
                style={getButtonStyles(FilterOptions.All, selectedValue).base as ViewStyle[]}
                onPress={() => setFilter(FilterOptions.All)}
            >
                <Text style={getButtonStyles(FilterOptions.All, selectedValue).labelBase as TextStyle[]}>Todos</Text>
            </TouchableOpacity>
            <TouchableOpacity 
                style={getButtonStyles(FilterOptions.Pending, selectedValue).base as ViewStyle[]}
                onPress={() => setFilter(FilterOptions.Pending)}
            >
                <Text style={getButtonStyles(FilterOptions.Pending, selectedValue).labelBase as TextStyle[]}>Pendentes</Text>
            </TouchableOpacity>
            <TouchableOpacity 
                style={getButtonStyles(FilterOptions.Done, selectedValue).base as ViewStyle[]}
                onPress={() => setFilter(FilterOptions.Done)}
            >
                <Text style={getButtonStyles(FilterOptions.Done, selectedValue).labelBase as TextStyle[]}>Concluídos</Text>
            </TouchableOpacity>
        </View>
    );
}


// --- Componente AddTodoForm (Estilizado conforme o design) ---

function AddTodoForm({ addTodoHandler }: AddTodoProps) {
    const [text, setText] = React.useState("");

    const handlePress = () => {
        if (text.trim().length === 0) return;

        addTodoHandler(text);
        setText("");
        Keyboard.dismiss();
    };

    return (
        <View style={appStyles.inputContainer}>
            <TextInput
                value={text}
                onChangeText={setText}
                style={appStyles.textInput}
                placeholder="O que você precisa fazer?"
                placeholderTextColor="#555" // Cor de placeholder mais visível
                onSubmitEditing={handlePress}
                returnKeyType="done"
            />
        </View>
    );
}

// --- Componente Footer (Preservado) ---
function Footer() {
    const db = useSQLiteContext();

    const [sqliteVersion, setSqliteVersion] = useState<string>("");
    const [dbVersion, setDBVersion] = useState<string>();

    useEffect(() => {
        async function setup() {
            try {
                const sqliteVersionResult = await getSQLiteVersion(db);
                if (sqliteVersionResult) {
                    setSqliteVersion(sqliteVersionResult['sqlite_version()']);
                } else {
                    setSqliteVersion('unknown');
                }

                const dbVersionResult = await getDBVersion(db);
                if (dbVersionResult) {
                    setDBVersion(dbVersionResult['user_version'].toString());
                } else {
                    setDBVersion('unknown');
                }
            } catch (e) {
                console.error("SQLite Setup Error:", e);
                setSqliteVersion('error');
                setDBVersion('error');
            }
        }

        setup();
    }, [db]);

    return (
        <View style={appStyles.footer}>
            <Text style={appStyles.footerText}>SQLite version: {sqliteVersion} / DBVersion: {dbVersion}</Text>
        </View>
    );
}

// --- Componente TodoList (Lógica Principal) ---

function TodoList() {

    const [todos, setTodos] = React.useState<TodoItem[]>([]);

    const db = useSQLiteContext();

    // Carrega todos os itens do banco de dados na inicialização
    useEffect(() => {
        async function load() {
            const result = await getAllTodos(db);
            // Ordena: não concluídos primeiro
            setTodos(result.sort((a, b) => (a.done === b.done ? 0 : a.done ? 1 : -1))); 
        }

        load();

    }, [db])

    const [filter, setFilter] = React.useState<FilterOptions>(FilterOptions.All);

    const addTodo = async (text: string) => {
        const newTodo = await createTodo(db, text);
        // Adiciona o novo e reordena (pendente primeiro)
        setTodos(([...todos, newTodo]).sort((a, b) => (a.done === b.done ? 0 : a.done ? 1 : -1)));
    };

    // Alterna o status da tarefa (chamado pelo swipe)
    const toggleTodo = async (id: uuid) => {
        const currentTodo = todos.find(todo => todo.id === id);
        if (!currentTodo) {
             console.warn(`Todo with id ${id} not found`);
             return;
        }
        
        const newStatus = !currentTodo.done;

        const updatedTodo = await updateTodoStatus(db, id, newStatus);

        if (updatedTodo) {
            const newTodos = todos.map(todo => todo.id === updatedTodo.id ? updatedTodo : todo);
            // Reordena a lista após a atualização
            setTodos(newTodos.sort((a, b) => (a.done === b.done ? 0 : a.done ? 1 : -1)));
        } else {
            console.warn(`Falha ao atualizar o status do Todo com id ${id}`);
        }
    };

    return (
        <View style={appStyles.mainContent}>
            <Text style={appStyles.headerTitle}>
                TODO List
            </Text>
            <AddTodoForm addTodoHandler={addTodo} />
            <TodosFilter selectedValue={filter} setFilter={setFilter} />
            <FlatList
                style={appStyles.list}
                data={todos.filter(todo => {
                    switch (filter) {
                        case FilterOptions.All:
                            return true;
                        case FilterOptions.Pending:
                            return !todo.done;
                        case FilterOptions.Done:
                            return todo.done;
                        default:
                            return true;
                    }
                }).sort((a, b) => {
                    // Ordena por data de criação, mais recente primeiro
                    const aDate = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                    const bDate = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                    return bDate - aDate;
                })}
                renderItem={({ item }) => (
                    <ListItem todoItem={item} toggleTodo={toggleTodo} />
                )}
                keyExtractor={(item) => item.id.toString()}
            />
            <Text style={appStyles.swipeHint}>
                * Dica: Deslize para a esquerda para alterar o status da tarefa.
            </Text>
        </View>
    );
}

// --- Componente Index (Ponto de entrada da tela) ---

// Este componente é o ponto de entrada da tela e só renderiza a TodoList,
// pois o Layout já forneceu a SafeArea e o SQLiteProvider.
export default function Index() {
    return (
        <View style={{ flex: 1, backgroundColor: "white" }}>
            <TodoList />
            <Footer />
        </View>
    );
}

// --- Estilos ---

const appStyles = StyleSheet.create({
    mainContent: {
        flex: 1,
        alignItems: "center",
        backgroundColor: "white",
        width: "100%", 
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: "bold",
        marginTop: 20,
        marginBottom: 10,
    },
    inputContainer: {
        width: "90%",
        marginTop: 10,
        marginBottom: 5,
        alignItems: "center",
    },
    textInput: {
        width: "100%",
        backgroundColor: 'white',
        borderWidth: 1,
        borderColor: '#ccc',
        padding: 15,
        borderRadius: 50, // Arredondamento do design
        fontSize: 16,
        color: '#000',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 2,
    },
    list: {
        width: "90%",
        backgroundColor: "white",
        paddingTop: 10,
        marginTop: 10,
    },
    swipeHint: {
        fontSize: 12,
        color: '#888',
        marginBottom: 10,
    },
    footer: {
        padding: 10,
        borderTopWidth: 1,
        borderTopColor: '#eee',
        width: '100%',
        alignItems: 'center',
    },
    footerText: {
        fontSize: 10,
        color: '#aaa',
    }
});

// Estilos de lista que dependem da largura da tela, definidos como função
const listStyles = (windowWidth: number) => StyleSheet.create({
    itemContainer: {
        backgroundColor: 'white',
        flexDirection: "row", 
        alignItems: "center", 
        justifyContent: "space-between",
        minHeight: 50,
        paddingHorizontal: 15,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    itemText: {
        fontSize: 16,
        color: '#333',
        flexShrink: 1, // Permite que o texto quebre ou encurte
    },
    itemDoneText: {
        fontSize: 16,
        color: '#888',
        textDecorationLine: "line-through",
        flexShrink: 1, // Permite que o texto quebre ou encurte
    },
    rightAction: {
        justifyContent: 'center',
        alignItems: 'flex-end',
        paddingRight: 20,
        width: windowWidth * 0.4, // Largura de 40% para a área de ação
    },
    actionText: {
        color: 'white',
        fontWeight: 'bold',
    },
});


const filterStyles = StyleSheet.create({
    filterMenu: {
        flexDirection: "row",
        justifyContent: "space-around",
        width: "90%",
        marginTop: 20,
        marginBottom: 10,
    },
    button: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 50,
        minWidth: '30%',
        textAlign: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 2,
    },
    label: {
        fontSize: 14,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    // TODOS (VERDE ESCURO / VERDE CLARO)
    buttonAll: {
        backgroundColor: 'white',
        borderColor: '#0F7D00',
        borderWidth: 1,
    },
    buttonAllSelected: {
        backgroundColor: '#0F7D00', // Verde Escuro
        borderWidth: 0,
    },
    buttonAllLabel: {
        color: '#0F7D00',
    },
    buttonAllSelectedLabel: {
        color: 'white',
    },
    // PENDENTES (PÊSSEGO / LARANJA)
    buttonPending: {
        backgroundColor: '#FFEFDB', // Pêssego Claro
    },
    buttonPendingSelected: {
        backgroundColor: '#FFC588', // Laranja Suave
    },
    buttonPendingLabel: {
        color: '#D47B00', // Laranja Escuro para contraste
    },
    buttonPendingSelectedLabel: {
        color: '#333',
    },
    // CONCLUÍDOS (AZUL CLARO / AZUL)
    buttonDone: {
        backgroundColor: '#E6F0F4', // Azul Claro
    },
    buttonDoneSelected: {
        backgroundColor: '#B3D9E6', // Azul Médio
    },
    buttonDoneLabel: {
        color: '#3B82F6', // Azul Padrão para contraste
    },
    buttonDoneSelectedLabel: {
        color: '#333',
    },
});
