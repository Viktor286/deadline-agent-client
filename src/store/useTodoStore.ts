import { create } from 'zustand';

export interface Todo {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
}

interface TodoStore {
  todos: Todo[];
  addTodo: (text: string) => void;
  toggleTodo: (id: string) => void;
  deleteTodo: (id: string) => void;
  clearCompleted: () => void;
  setTodos: (todos: Todo[]) => void;
}

export const useTodoStore = create<TodoStore>((set) => ({
  todos: [],
  setTodos: (todos: Todo[]) => set({ todos: Array.isArray(todos) ? todos : [] }),
  addTodo: (text: string) =>
    set((state) => {
      const currentTodos = Array.isArray(state.todos) ? state.todos : [];
      const newTodos = [
        ...currentTodos,
        {
          id: crypto.randomUUID(),
          text,
          completed: false,
          createdAt: Date.now(),
        },
      ];
      if (typeof window !== 'undefined') {
        localStorage.setItem('todo-storage', JSON.stringify(newTodos));
      }
      return { todos: newTodos };
    }),
  toggleTodo: (id: string) =>
    set((state) => {
      const currentTodos = Array.isArray(state.todos) ? state.todos : [];
      const newTodos = currentTodos.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      );
      if (typeof window !== 'undefined') {
        localStorage.setItem('todo-storage', JSON.stringify(newTodos));
      }
      return { todos: newTodos };
    }),
  deleteTodo: (id: string) =>
    set((state) => {
      const currentTodos = Array.isArray(state.todos) ? state.todos : [];
      const newTodos = currentTodos.filter((todo) => todo.id !== id);
      if (typeof window !== 'undefined') {
        localStorage.setItem('todo-storage', JSON.stringify(newTodos));
      }
      return { todos: newTodos };
    }),
  clearCompleted: () =>
    set((state) => {
      const currentTodos = Array.isArray(state.todos) ? state.todos : [];
      const newTodos = currentTodos.filter((todo) => !todo.completed);
      if (typeof window !== 'undefined') {
        localStorage.setItem('todo-storage', JSON.stringify(newTodos));
      }
      return { todos: newTodos };
    }),
}));
