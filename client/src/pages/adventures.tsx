import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Wand2, Trash2, BookOpen, ArrowLeft, Edit, MapPin, Users, Sword } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Adventure } from "@shared/schema";

export default function Adventures() {
  const { toast } = useToast();

  const { data: adventures, isLoading } = useQuery<Adventure[]>({
    queryKey: ["/api/adventures"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (adventureId: string) => {
      return apiRequest("DELETE", `/api/adventures/${adventureId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/adventures"] });
      toast({
        title: "Adventure deleted",
        description: "The adventure has been removed from your library",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Failed to delete",
        description: error.message || "Could not delete adventure",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 sm:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <Skeleton className="h-12 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-64" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link href="/">
              <Button variant="ghost" size="sm" className="mb-2" data-testid="button-back-home">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
              </Button>
            </Link>
            <h1 className="font-serif text-4xl font-bold">
              <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
                Adventure Library
              </span>
            </h1>
            <p className="text-muted-foreground mt-2">
              Manage your AI-generated adventures
            </p>
          </div>
          <Link href="/create-adventure">
            <Button size="lg" data-testid="button-create-new-adventure">
              <Wand2 className="w-5 h-5 mr-2" />
              Create New Adventure
            </Button>
          </Link>
        </div>

        {/* Adventures Grid */}
        {!adventures || adventures.length === 0 ? (
          <Card className="p-12">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
                <BookOpen className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-serif text-xl font-semibold">No Adventures Yet</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Create your first AI-generated adventure to begin your journey
              </p>
              <Link href="/create-adventure">
                <Button data-testid="button-create-first-adventure">
                  <Wand2 className="w-4 h-4 mr-2" />
                  Create Adventure
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {adventures.map((adventure) => {
              const world = adventure.world as any;
              const npcs = adventure.npcs as any[];
              const items = adventure.items as any[];
              const quests = adventure.quests as any[];

              return (
                <Card 
                  key={adventure.id} 
                  className="hover-elevate transition-all flex flex-col"
                  data-testid={`card-adventure-${adventure.id}`}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="font-serif text-xl truncate" data-testid={`text-adventure-name-${adventure.id}`}>
                          {adventure.name}
                        </CardTitle>
                        <CardDescription className="line-clamp-2 mt-2">
                          {adventure.prompt}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col gap-4">
                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex items-center gap-2 text-sm">
                        <MapPin className="w-4 h-4 text-muted-foreground" />
                        <span className="text-muted-foreground">
                          {world?.locations?.length || 0} Locations
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Users className="w-4 h-4 text-muted-foreground" />
                        <span className="text-muted-foreground">
                          {npcs?.length || 0} NPCs
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Sword className="w-4 h-4 text-muted-foreground" />
                        <span className="text-muted-foreground">
                          {items?.length || 0} Items
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <BookOpen className="w-4 h-4 text-muted-foreground" />
                        <span className="text-muted-foreground">
                          {quests?.length || 0} Quests
                        </span>
                      </div>
                    </div>

                    {/* Date Created */}
                    <div className="text-xs text-muted-foreground">
                      Created {new Date(adventure.createdAt).toLocaleDateString()}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 mt-auto pt-4">
                      <Link href={`/room/create?adventureId=${adventure.id}`} className="flex-1">
                        <Button 
                          className="w-full" 
                          size="sm"
                          data-testid={`button-use-adventure-${adventure.id}`}
                        >
                          Use for Game
                        </Button>
                      </Link>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm"
                            data-testid={`button-delete-adventure-${adventure.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Adventure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete "{adventure.name}" from your library. 
                              This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteMutation.mutate(adventure.id)}
                              data-testid="button-confirm-delete"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
