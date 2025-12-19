"use client";

import { useEffect, useState, useMemo } from "react";
import { Plus, Trash2, Check, Sparkles } from "lucide-react";
import { useTodoStore } from "@/store/useTodoStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";

export default function Home() {
  const [inputValue, setInputValue] = useState("");

  // Use Zustand selectors for better performance
  const todos = useTodoStore((state) => state.todos);
  const addTodo = useTodoStore((state) => state.addTodo);
  const toggleTodo = useTodoStore((state) => state.toggleTodo);
  const deleteTodo = useTodoStore((state) => state.deleteTodo);
  const clearCompleted = useTodoStore((state) => state.clearCompleted);

  // Rehydrate persisted state on mount
  useEffect(() => {
    useTodoStore.persist.rehydrate();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedText = inputValue.trim();
    if (trimmedText) {
      addTodo(trimmedText);
      setInputValue("");
    }
  };

  // Memoize filtered todos for performance
  const activeTodos = useMemo(
    () => todos.filter((todo) => !todo.completed),
    [todos],
  );
  const completedTodos = useMemo(
    () => todos.filter((todo) => todo.completed),
    [todos],
  );

  return (
    <div className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-3xl font-bold text-center">
              Todo App Demo
            </CardTitle>
            <p className="text-center text-muted-foreground mt-2">
              Showcasing React 19, Zustand, shadcn/ui & Tailwind CSS
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="What needs to be done?"
                className="h-12 flex-1"
              />
              <Button type="submit" size="lg" className="h-12 px-6">
                <Plus className="mr-2 h-4 w-4" />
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
                    <Sparkles className="mr-2 h-4 w-4" />
                    Clear Completed
                  </Button>
                )}
              </div>

              {todos.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <p className="text-lg">No todos yet!</p>
                  <p className="text-sm mt-2">Add your first task above.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {todos.map((todo) => (
                    <Card
                      key={todo.id}
                      className={`transition-all ${
                        todo.completed ? "opacity-60" : ""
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
                                ? "line-through text-muted-foreground"
                                : ""
                            }`}
                          >
                            {todo.text}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(todo.createdAt).toLocaleString()}
                          </p>
                        </div>
                        {todo.completed && (
                          <div className="text-primary mr-2">
                            <Check className="h-4 w-4" />
                          </div>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteTodo(todo.id)}
                          className="text-destructive hover:text-destructive/90"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {todos.length > 0 && (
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
            <div>Tailwind CSS v4</div>
            <div>Lucide Icons</div>
            <div>TypeScript</div>
            <div>Local Storage</div>
          </div>
        </div>
      </div>
    </div>
  );
}
