'use client';

import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus,
  faTrash,
  faCheck,
  faBroom,
} from '@fortawesome/free-solid-svg-icons';
import { useTodoStore } from '@/store/useTodoStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';

interface TodoFormData {
  todoText: string;
}

export default function Home() {
  const { todos, addTodo, toggleTodo, deleteTodo, clearCompleted, setTodos } =
    useTodoStore();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TodoFormData>({
    mode: 'onSubmit',
    defaultValues: {
      todoText: '',
    },
  });

  useEffect(() => {
    const stored = localStorage.getItem('todo-storage');
    if (stored) {
      try {
        const parsedTodos = JSON.parse(stored);
        setTodos(parsedTodos);
      } catch (e) {
        console.error('Failed to parse todos from localStorage', e);
      }
    }
  }, [setTodos]);

  const onSubmit = (data: TodoFormData) => {
    const trimmedText = data.todoText?.trim() || '';
    if (trimmedText) {
      addTodo(trimmedText);
      reset({ todoText: '' });
    }
  };

  const activeTodos = Array.isArray(todos)
    ? todos.filter((todo) => !todo.completed)
    : [];
  const completedTodos = Array.isArray(todos)
    ? todos.filter((todo) => todo.completed)
    : [];

  return (
    <div className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-3xl font-bold text-center">
              Todo App Demo
            </CardTitle>
            <p className="text-center text-muted-foreground mt-2">
              Showcasing React 19, Zustand, shadcn/ui, Tailwind, Font Awesome &
              react-hook-form
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleSubmit(onSubmit)} className="flex gap-2">
              <div className="flex-1">
                <Controller
                  name="todoText"
                  control={control}
                  rules={{
                    required: 'Please enter a todo',
                    validate: (value) =>
                      (value && value.trim().length > 0) || 'Todo must not be empty',
                  }}
                  render={({ field }) => (
                    <Input
                      {...field}
                      placeholder="What needs to be done?"
                      className="h-12"
                      autoComplete="off"
                    />
                  )}
                />
                {errors.todoText && (
                  <p className="text-destructive text-sm mt-1">
                    {errors.todoText.message}
                  </p>
                )}
              </div>
              <Button type="submit" size="lg" className="h-12 px-6">
                <FontAwesomeIcon icon={faPlus} className="mr-2" />
                Add
              </Button>
            </form>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">
                  Active Tasks ({activeTodos.length})
                </h2>
                {completedTodos.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={clearCompleted}
                    className="text-muted-foreground"
                  >
                    <FontAwesomeIcon icon={faBroom} className="mr-2" />
                    Clear Completed
                  </Button>
                )}
              </div>

              {!Array.isArray(todos) || todos.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <p className="text-lg">No todos yet!</p>
                  <p className="text-sm mt-2">Add your first task above.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {Array.isArray(todos) && todos.map((todo) => (
                    <Card
                      key={todo.id}
                      className={`transition-all ${
                        todo.completed ? 'opacity-60' : ''
                      }`}
                    >
                      <CardContent className="flex items-center gap-3 py-4">
                        <Checkbox
                          checked={todo.completed}
                          onCheckedChange={() => toggleTodo(todo.id)}
                          className="mt-0.5"
                        />
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-base ${
                              todo.completed
                                ? 'line-through text-muted-foreground'
                                : ''
                            }`}
                          >
                            {todo.text}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(todo.createdAt).toLocaleString()}
                          </p>
                        </div>
                        {todo.completed && (
                          <div className="text-green-500 mr-2">
                            <FontAwesomeIcon icon={faCheck} />
                          </div>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteTodo(todo.id)}
                          className="text-destructive hover:text-destructive/90"
                        >
                          <FontAwesomeIcon icon={faTrash} />
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {Array.isArray(todos) && todos.length > 0 && (
                <div className="pt-4 border-t border-border">
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>Total: {todos.length} tasks</span>
                    <span>Completed: {completedTodos.length}</span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="mt-8 p-4 bg-card rounded-lg border border-border">
          <h3 className="font-semibold mb-2">Tech Stack Used:</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm text-muted-foreground">
            <div>React 19</div>
            <div>Next.js 16</div>
            <div>Zustand</div>
            <div>shadcn/ui</div>
            <div>Tailwind CSS</div>
            <div>Font Awesome</div>
            <div>react-hook-form</div>
            <div>Local Storage</div>
          </div>
        </div>
      </div>
    </div>
  );
}
