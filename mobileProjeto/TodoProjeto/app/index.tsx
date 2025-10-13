import React, { useEffect, useState } from "react";
import { 
    StyleSheet, Text, TextInput, TouchableOpacity, View, 
    Animated, Dimensions, TextStyle, ViewStyle, Keyboard,
} from "react-native";
import { 
    FlatList, Swipeable, RectButton 
} from "react-native-gesture-handler";

import { createTodo, getAllTodos, getDBVersion, getSQLiteVersion, updateTodoStatus } from "@/lib/db";
import { TodoItem, uuid } from "@/lib/types";
import { useSQLiteContext } from "expo-sqlite";

const { width } = Dimensions.get('window');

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

function ListItem({ todoItem, toggleTodo }: ListItemProps) {

    const handleToggle = (id: uuid) => {
        toggleTodo(id);
    };

    const renderRightActions = (progress: Animated.AnimatedInterpolation<number>, dragX: Animated.AnimatedInterpolation<number>) => {
        
        const actionText = todoItem.done ? 'PENDENTE' : 'CONCLUIR';
        const actionColor = todoItem.done ? '#D62828' : '#0F7D00';

        const actionWidth = width * 0.4;
        
        const scale = dragX.interpolate({
            inputRange: [-actionWidth, 0],
            outputRange: [1, 0],
            extrapolate: 'clamp',
        });

        return (
            <RectButton 
                style={[listStyles(width).rightAction, { backgroundColor: actionColor } as ViewStyle]} 
                onPress={() => handleToggle(todoItem.id)}
            >
                <Animated.Text 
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

enum FilterOptions {
    All = "all",
    Pending = "pending",
    Done = "done"
}

function getButtonStyles(option: FilterOptions, selectedValue: FilterOptions): { base: (ViewStyle | TextStyle)[], labelBase: (ViewStyle | TextStyle)[] } {
    const isSelected = selectedValue === option;
    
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
                placeholderTextColor="#555"
                onSubmitEditing={handlePress}
                returnKeyType="done"
            />
        </View>
    );
}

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

function TodoList() {

    const [todos, setTodos] = React.useState<TodoItem[]>([]);

    const db = useSQLiteContext();

    useEffect(() => {
        async function load() {
            const result = await getAllTodos(db);
            setTodos(result.sort((a, b) => (a.done === b.done ? 0 : a.done ? 1 : -1))); 
        }

        load();

    }, [db])

    const [filter, setFilter] = React.useState<FilterOptions>(FilterOptions.All);

    const addTodo = async (text: string) => {
        const newTodo = await createTodo(db, text);
        setTodos(([...todos, newTodo]).sort((a, b) => (a.done === b.done ? 0 : a.done ? 1 : -1)));
    };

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

export default function Index() {
    return (
        <View style={{ flex: 1, backgroundColor: "white" }}>
            <TodoList />
            <Footer />
        </View>
    );
}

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
        borderRadius: 50,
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
        flexShrink: 1,
    },
    itemDoneText: {
        fontSize: 16,
        color: '#888',
        textDecorationLine: "line-through",
        flexShrink: 1,
    },
    rightAction: {
        justifyContent: 'center',
        alignItems: 'flex-end',
        paddingRight: 20,
        width: windowWidth * 0.4,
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
    buttonAll: {
        backgroundColor: 'white',
        borderColor: '#0F7D00',
        borderWidth: 1,
    },
    buttonAllSelected: {
        backgroundColor: '#0F7D00',
        borderWidth: 0,
    },
    buttonAllLabel: {
        color: '#0F7D00',
    },
    buttonAllSelectedLabel: {
        color: 'white',
    },
    buttonPending: {
        backgroundColor: '#FFEFDB',
    },
    buttonPendingSelected: {
        backgroundColor: '#FFC588',
    },
    buttonPendingLabel: {
        color: '#D47B00',
    },
    buttonPendingSelectedLabel: {
        color: '#333',
    },
    buttonDone: {
        backgroundColor: '#E6F0F4',
    },
    buttonDoneSelected: {
        backgroundColor: '#B3D9E6',
    },
    buttonDoneLabel: {
        color: '#3B82F6',
    },
    buttonDoneSelectedLabel: {
        color: '#333',
    },
});
