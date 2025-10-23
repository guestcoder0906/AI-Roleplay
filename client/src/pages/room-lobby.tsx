import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Copy, Check, Play, Users, Loader2, Bot, Plus } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import type { Room, RoomPlayer } from "@shared/schema";

interface RoomWithDetails extends Room {
  adventureName?: string;
}

interface RoomPlayerWithDetails extends RoomPlayer {
  characterName?: string;
  characterClass?: string;
  isAI?: boolean;
}

export default function RoomLobby() {
  const [, params] = useRoute("/room/:roomId");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const roomId = params?.roomId;
  const [copied, setCopied] = useState(false);
  const [ws, setWs] = useState<WebSocket | null>(null);

  const { data: room, isLoading } = useQuery<RoomWithDetails>({
    queryKey: ["/api/rooms", roomId],
    enabled: !!roomId,
    refetchInterval: 2000, // Poll every 2 seconds
  });

  const { data: players } = useQuery<RoomPlayerWithDetails[]>({
    queryKey: ["/api/rooms", roomId, "players"],
    enabled: !!roomId,
    refetchInterval: 2000,
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (isSinglePlayer: boolean) => {
      return apiRequest("PATCH", `/api/rooms/${roomId}/settings`, { isSinglePlayer });
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/rooms", roomId] });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Failed to Update Settings",
        description: error.message || "Could not update room settings",
      });
    },
  });

  const handleSinglePlayerToggle = (checked: boolean) => {
    updateSettingsMutation.mutate(checked);
  };

  const isSinglePlayer = room?.isSinglePlayer || false;

  const addAICompanionMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/rooms/${roomId}/add-ai-companion`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rooms", roomId, "players"] });
      toast({
        title: "AI Companion Added",
        description: "An AI player has joined your party",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Failed to Add AI",
        description: error.message || "Could not add AI companion",
      });
    },
  });

  const readyMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/rooms/${roomId}/ready`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rooms", roomId, "players"] });
      toast({
        title: "Ready!",
        description: isSinglePlayer ? "Ready to start solo adventure" : "Waiting for other players...",
      });
    },
  });

  const startMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/rooms/${roomId}/start`, { isSinglePlayer });
    },
    onSuccess: () => {
      setLocation(`/game/${roomId}`);
    },
    onError: (error: any) => {
      toast({
        title: "Cannot Start",
        description: error.message || "Not all players are ready.",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (!roomId) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      socket.send(JSON.stringify({ type: 'join_room', roomId }));
    };

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'player_joined' || message.type === 'player_left' || message.type === 'player_ready' || message.type === 'player_update') {
        queryClient.invalidateQueries({ queryKey: ["/api/rooms", roomId, "players"] });
      }
      if (message.type === 'room_settings_updated') {
        queryClient.invalidateQueries({ queryKey: ["/api/rooms", roomId] });
      }
      if (message.type === 'game_started') {
        // Redirect all players to the game page
        setLocation(`/game/${roomId}`);
      }
    };

    setWs(socket);

    return () => {
      socket.close();
    };
  }, [roomId]);

  const copyRoomCode = () => {
    if (room?.code) {
      navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: "Copied!",
        description: "Room code copied to clipboard",
      });
    }
  };

  const currentPlayerId = sessionStorage.getItem("playerId");
  const currentPlayer = players?.find(p => p.playerId === currentPlayerId);
  const isHost = room?.hostId === currentPlayerId;
  const humanPlayers = players?.filter(p => !p.isAI) || [];
  const aiPlayers = players?.filter(p => p.isAI) || [];
  // AI players are automatically ready - only check human players
  const allPlayersReady = humanPlayers.every(p => p.isReady) && humanPlayers.length > 0;
  const canAddAI = (players?.length || 0) < (room?.maxPlayers || 4);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" data-testid="loader-room-loading" />
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Room Not Found</CardTitle>
            <CardDescription>
              This room doesn't exist or has been closed.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setLocation("/")} className="w-full" data-testid="button-back-to-home">
              Back to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => setLocation("/")}
            className="mb-4"
            data-testid="button-back-home"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Leave Room
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Room Info */}
          <div className="lg:col-span-2 space-y-6">
            <Card data-testid="card-room-info">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="font-serif text-3xl mb-2">
                      {room.adventureName || "Adventure Lobby"}
                    </CardTitle>
                    <CardDescription>
                      {isHost ? "You are the host" : "Waiting for host to start"}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    {isHost && (
                      <Badge variant="default" className="ml-2">Host</Badge>
                    )}
                    {isSinglePlayer && (
                      <Badge variant="secondary" className="ml-2" data-testid="badge-single-player">
                        Solo Mode
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-center gap-4 p-6 bg-muted/50 rounded-lg">
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground mb-2">Room Code</p>
                    <div className="flex items-center gap-2">
                      <p className="font-mono text-5xl font-bold tracking-widest" data-testid="text-room-code">
                        {room.code}
                      </p>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={copyRoomCode}
                        data-testid="button-copy-code"
                      >
                        {copied ? (
                          <Check className="w-5 h-5 text-chart-3" />
                        ) : (
                          <Copy className="w-5 h-5" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>

                <Separator />

                <div>
                  <h3 className="font-semibold mb-3">
                    Players ({players?.length || 0}/{room.maxPlayers})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {humanPlayers.map((player) => (
                      <div
                        key={player.id}
                        className="flex items-center gap-3 p-3 rounded-lg bg-muted/50"
                        data-testid={`player-${player.playerId}`}
                      >
                        <Avatar>
                          <AvatarFallback className="bg-primary text-primary-foreground">
                            {player.characterName?.[0] || player.playerId.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">
                            {player.characterName || `Player ${player.playerId.slice(0, 6)}`}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {player.characterClass || "No character"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {player.isReady && (
                            <Badge variant="default" className="bg-chart-3">Ready</Badge>
                          )}
                          {player.playerId === room.hostId && (
                            <Badge variant="secondary">Host</Badge>
                          )}
                        </div>
                      </div>
                    ))}

                    {aiPlayers.map((player) => (
                      <div
                        key={player.id}
                        className="flex items-center gap-3 p-3 rounded-lg bg-accent/10 border border-accent"
                        data-testid={`ai-player-${player.id}`}
                      >
                        <Avatar>
                          <AvatarFallback className="bg-accent text-accent-foreground">
                            <Bot className="w-4 h-4" />
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">
                            {player.characterName || "AI Companion"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {player.characterClass || "AI Character"}
                          </p>
                        </div>
                        <Badge variant="secondary" className="bg-accent/20">
                          <Bot className="w-3 h-3 mr-1" />
                          AI
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Actions */}
          <div className="space-y-6">
            <Card data-testid="card-actions">
              <CardHeader>
                <CardTitle>Actions</CardTitle>
                <CardDescription>
                  Prepare for your adventure
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {isHost && (
                  <>
                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <div className="space-y-0.5">
                        <Label htmlFor="single-player-mode" className="text-sm font-medium">
                          Single Player Mode
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Play solo without waiting
                        </p>
                      </div>
                      <Switch
                        id="single-player-mode"
                        checked={isSinglePlayer}
                        onCheckedChange={handleSinglePlayerToggle}
                        disabled={updateSettingsMutation.isPending}
                        data-testid="switch-single-player"
                      />
                    </div>

                    <Button
                      onClick={() => addAICompanionMutation.mutate()}
                      variant="outline"
                      className="w-full"
                      disabled={!canAddAI || addAICompanionMutation.isPending}
                      data-testid="button-add-ai-companion"
                    >
                      <Bot className="w-4 h-4 mr-2" />
                      {addAICompanionMutation.isPending ? "Adding..." : "Add AI Companion"}
                    </Button>
                    {!canAddAI && (
                      <p className="text-xs text-muted-foreground text-center">
                        Room is full
                      </p>
                    )}
                    <Separator />
                  </>
                )}

                {!currentPlayer?.isReady && (
                  <Button
                    onClick={() => readyMutation.mutate()}
                    className="w-full"
                    disabled={readyMutation.isPending || !currentPlayer?.characterId}
                    data-testid="button-ready"
                  >
                    <Check className="w-4 h-4 mr-2" />
                    {readyMutation.isPending ? "Updating..." : "Ready"}
                  </Button>
                )}

                {currentPlayer?.isReady && (
                  <div className="p-4 bg-chart-3/10 border border-chart-3 rounded-lg text-center">
                    <Check className="w-8 h-8 text-chart-3 mx-auto mb-2" />
                    <p className="font-medium text-chart-3">You're Ready!</p>
                  </div>
                )}

                {isHost && (
                  <>
                    <Separator />
                    <Button
                      onClick={() => startMutation.mutate()}
                      variant="default"
                      className="w-full"
                      disabled={(!allPlayersReady && !isSinglePlayer) || !currentPlayer?.isReady || startMutation.isPending}
                      data-testid="button-start-game"
                    >
                      <Play className="w-4 h-4 mr-2" />
                      {startMutation.isPending ? "Starting..." : "Start Adventure"}
                    </Button>
                    {!isSinglePlayer && !allPlayersReady && (
                      <p className="text-xs text-muted-foreground text-center">
                        All players must be ready
                      </p>
                    )}
                    {isSinglePlayer && !currentPlayer?.isReady && (
                      <p className="text-xs text-muted-foreground text-center">
                        You must be ready to start
                      </p>
                    )}
                  </>
                )}

                {!isHost && !allPlayersReady && (
                  <div className="p-4 bg-muted rounded-lg text-center">
                    <Users className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">
                      Waiting for all players to be ready
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {!currentPlayer?.characterId && (
              <Card className="border-chart-4">
                <CardHeader>
                  <CardTitle className="text-chart-4">Character Required</CardTitle>
                  <CardDescription>
                    You need a character to join this adventure
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    onClick={() => setLocation(`/create-character?adventureId=${room.adventureId}&roomId=${roomId}`)}
                    variant="outline"
                    className="w-full"
                    data-testid="button-create-character-lobby"
                  >
                    Create Character
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
