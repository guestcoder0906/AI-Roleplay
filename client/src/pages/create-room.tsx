import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, ArrowLeft, Wand2, MapPin, Users, Sword, BookOpen, Plus } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Adventure } from "@shared/schema";

export default function CreateRoom() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const params = new URLSearchParams(window.location.search);
  const preselectedAdventureId = params.get("adventureId");
  const characterId = params.get("characterId");
  
  const [selectedAdventureId, setSelectedAdventureId] = useState<string | null>(
    preselectedAdventureId
  );

  const { data: adventures, isLoading: loadingAdventures } = useQuery<Adventure[]>({
    queryKey: ["/api/adventures"],
  });

  const createRoomMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/rooms", { characterId });
    },
    onSuccess: (data) => {
      setLocation(`/room/${data.id}`);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Create Room",
        description: error.message || "Something went wrong.",
        variant: "destructive",
      });
      // Clear characterId from URL to allow user to retry
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
      setLocation("/");
    },
  });

  // Auto-create room if characterId is provided
  useEffect(() => {
    if (characterId) {
      createRoomMutation.mutate();
    }
  }, [characterId]);

  // Reset selectedAdventureId if preselected adventure doesn't exist
  useEffect(() => {
    if (selectedAdventureId && adventures && !adventures.find(a => a.id === selectedAdventureId)) {
      setSelectedAdventureId(null);
      toast({
        title: "Adventure Not Found",
        description: "The selected adventure no longer exists. Please choose another.",
        variant: "destructive",
      });
    }
  }, [adventures, selectedAdventureId]);

  // If characterId is provided, show loading state
  if (characterId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Creating Room</CardTitle>
            <CardDescription>
              Setting up your multiplayer adventure...
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center py-8">
            <Loader2 className="w-12 h-12 animate-spin text-primary" data-testid="loader-creating-room" />
          </CardContent>
        </Card>
      </div>
    );
  }

  // Otherwise, show adventure selection
  if (loadingAdventures) {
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

  const selectedAdventure = adventures?.find(a => a.id === selectedAdventureId);

  return (
    <div className="min-h-screen bg-background p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <Link href="/">
            <Button variant="ghost" size="sm" className="mb-2" data-testid="button-back-home">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
          <h1 className="font-serif text-4xl font-bold">
            <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              Create Game Room
            </span>
          </h1>
          <p className="text-muted-foreground mt-2">
            Select an adventure to begin your quest
          </p>
        </div>

        {/* Selected Adventure Display */}
        {selectedAdventure && (
          <Card className="border-primary" data-testid="card-selected-adventure">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <CardTitle className="font-serif text-2xl">
                    {selectedAdventure.name}
                  </CardTitle>
                  <CardDescription className="mt-2">
                    {selectedAdventure.prompt}
                  </CardDescription>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setSelectedAdventureId(null)}
                  data-testid="button-change-adventure"
                >
                  Change
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {(() => {
                  const world = selectedAdventure.world as any;
                  const npcs = selectedAdventure.npcs as any[];
                  const items = selectedAdventure.items as any[];
                  const quests = selectedAdventure.quests as any[];
                  
                  return (
                    <>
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
                    </>
                  );
                })()}
              </div>
              
              <div className="pt-4 border-t">
                <Link href={`/create-character?adventureId=${selectedAdventure.id}`}>
                  <Button 
                    size="lg" 
                    className="w-full"
                    data-testid="button-proceed-to-character"
                  >
                    <Plus className="w-5 h-5 mr-2" />
                    Create Character & Room
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Adventure Selection Grid */}
        {!selectedAdventureId && (
          <>
            {!adventures || adventures.length === 0 ? (
              <Card className="p-12">
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
                    <BookOpen className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="font-serif text-xl font-semibold">No Adventures Yet</h3>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    Create your first AI-generated adventure to begin hosting games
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
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold">
                    Choose Your Adventure
                  </h2>
                  <Link href="/create-adventure">
                    <Button variant="outline" data-testid="button-create-new-adventure">
                      <Wand2 className="w-4 h-4 mr-2" />
                      Create New
                    </Button>
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {adventures.map((adventure) => {
                    const world = adventure.world as any;
                    const npcs = adventure.npcs as any[];
                    const items = adventure.items as any[];
                    const quests = adventure.quests as any[];

                    return (
                      <Card 
                        key={adventure.id}
                        className="hover-elevate transition-all cursor-pointer"
                        onClick={() => setSelectedAdventureId(adventure.id)}
                        data-testid={`card-adventure-${adventure.id}`}
                      >
                        <CardHeader>
                          <CardTitle className="font-serif text-xl truncate" data-testid={`text-adventure-name-${adventure.id}`}>
                            {adventure.name}
                          </CardTitle>
                          <CardDescription className="line-clamp-2">
                            {adventure.prompt}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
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

                          <Button 
                            className="w-full" 
                            size="sm"
                            data-testid={`button-select-adventure-${adventure.id}`}
                          >
                            Select Adventure
                          </Button>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
