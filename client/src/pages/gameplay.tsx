import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Send, SkipForward, Loader2, Sparkles, Clock, MapPin, Cloud, FileText, X } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export default function Gameplay() {
  const [, params] = useRoute("/game/:roomId");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const roomId = params?.roomId;

  const [action, setAction] = useState("");
  const [aiStatuses, setAiStatuses] = useState<any[]>([]);
  const [statsOpen, setStatsOpen] = useState(true);
  const [characterViewerOpen, setCharacterViewerOpen] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [ws, setWs] = useState<WebSocket | null>(null);

  const { data: room } = useQuery({
    queryKey: ["/api/rooms", roomId],
    enabled: !!roomId,
    refetchInterval: 3000,
  });

  const { data: messages } = useQuery({
    queryKey: ["/api/rooms", roomId, "messages"],
    enabled: !!roomId,
    refetchInterval: 2000,
  });

  const { data: players } = useQuery({
    queryKey: ["/api/rooms", roomId, "players"],
    enabled: !!roomId,
    refetchInterval: 3000,
  });

  const currentPlayerId = sessionStorage.getItem("playerId");
  const currentPlayerData = players?.find((p: any) => p.playerId === currentPlayerId);
  
  const { data: currentCharacter } = useQuery({
    queryKey: ["/api/characters", currentPlayerData?.characterId],
    enabled: !!currentPlayerData?.characterId,
  });

  const validateActionMutation = useMutation({
    mutationFn: async (actionToValidate: string) => {
      return apiRequest("POST", `/api/rooms/${roomId}/validate-action`, {
        action: actionToValidate,
      });
    },
  });

  const submitTurnMutation = useMutation({
    mutationFn: async (turnAction: string | null) => {
      return apiRequest("POST", `/api/rooms/${roomId}/turn`, {
        action: turnAction,
        isSkipped: !turnAction,
      });
    },
    onSuccess: () => {
      setAction("");
      setValidationError(null);
      queryClient.invalidateQueries({ queryKey: ["/api/rooms", roomId, "messages"] });
      toast({
        title: "Turn Submitted",
        description: "Waiting for other players...",
      });
    },
  });

  useEffect(() => {
    if (!roomId) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      socket.send(JSON.stringify({ type: 'join_game', roomId }));
    };

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      
      if (message.type === 'ai_status') {
        setAiStatuses(prev => [...prev, message.data].slice(-5));
      } else if (message.type === 'story_update') {
        queryClient.invalidateQueries({ queryKey: ["/api/rooms", roomId, "messages"] });
        if (currentPlayerData?.characterId) {
          queryClient.invalidateQueries({ queryKey: ["/api/characters", currentPlayerData.characterId] });
        }
        setAiStatuses([]);
      } else if (message.type === 'turn_submitted') {
        queryClient.invalidateQueries({ queryKey: ["/api/rooms", roomId, "players"] });
      }
    };

    setWs(socket);

    return () => {
      socket.close();
    };
  }, [roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async () => {
    if (!action.trim()) {
      toast({
        title: "Action Required",
        description: "Please describe what your character does.",
        variant: "destructive",
      });
      return;
    }

    // Clear previous validation error
    setValidationError(null);

    try {
      // Validate the action first
      const validation: any = await validateActionMutation.mutateAsync(action);
      
      if (!validation.isValid) {
        // Action is invalid - show error and don't submit
        setValidationError(validation.reason);
        toast({
          title: "Invalid Action",
          description: validation.reason,
          variant: "destructive",
        });
        return;
      }

      // Action is valid - submit the turn
      submitTurnMutation.mutate(action);
    } catch (error: any) {
      toast({
        title: "Validation Error",
        description: "Could not validate action. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleSkip = () => {
    submitTurnMutation.mutate(null);
  };

  const hasTurnSubmitted = currentPlayerData?.hasTurnSubmitted;

  const gameState = room?.gameState || {};
  const environment = gameState.environment || {};
  const timeOfDay = gameState.timeOfDay || "Day";

  if (!room) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="border-b bg-card/50 backdrop-blur">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-2.5 sm:py-3 lg:py-4 flex items-center justify-between gap-3 sm:gap-4 lg:gap-6">
          <div className="flex items-center gap-2 sm:gap-3 lg:gap-4 min-w-0 flex-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation("/")}
              data-testid="button-leave-game"
              className="shrink-0"
            >
              <ArrowLeft className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Leave</span>
            </Button>
            <Separator orientation="vertical" className="h-6 hidden sm:block" />
            <div className="min-w-0 flex-1">
              <h1 className="font-serif text-base sm:text-lg lg:text-xl font-bold truncate" data-testid="text-adventure-name">
                {room.adventureName || "Adventure"}
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Turn {room.currentTurn || 0}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-3 shrink-0 flex-wrap">
            {currentCharacter && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCharacterViewerOpen(true)}
                data-testid="button-view-character"
                className="shrink-0"
              >
                <FileText className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Character Data</span>
              </Button>
            )}
            <Badge variant="secondary" className="hidden lg:flex items-center gap-1.5 shrink-0">
              <Clock className="w-3 h-3" />
              <span className="text-xs">{timeOfDay}</span>
            </Badge>
            {environment.weather && (
              <Badge variant="secondary" className="hidden lg:flex items-center gap-1.5 shrink-0">
                <Cloud className="w-3 h-3" />
                <span className="text-xs">{environment.weather}</span>
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col min-w-0">
          {/* Messages */}
          <ScrollArea className="flex-1 p-2 sm:p-4">
            <div className="max-w-4xl mx-auto space-y-3 sm:space-y-4">
              {messages?.map((message: any, index: number) => (
                <div
                  key={message.id || index}
                  className={message.type === 'ai_response' ? "space-y-2" : ""}
                  data-testid={`message-${index}`}
                >
                  {message.type === 'player_action' && (
                    <div className="flex justify-end">
                      <div className="max-w-full sm:max-w-2xl w-full sm:w-auto">
                        <div className="flex items-center gap-2 justify-end mb-1">
                          <span className="text-sm font-medium truncate">{message.characterName}</span>
                          <Avatar className="w-6 h-6 shrink-0">
                            <AvatarFallback className="text-xs">
                              {message.characterName?.[0]}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                        <Card className="bg-secondary">
                          <CardContent className="p-2 sm:p-3">
                            <p className="text-sm break-words">{message.content}</p>
                          </CardContent>
                        </Card>
                      </div>
                    </div>
                  )}

                  {message.type === 'ai_response' && (
                    <div className="flex justify-start">
                      <div className="max-w-full sm:max-w-3xl w-full sm:w-auto">
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                            <Sparkles className="w-3 h-3 text-primary" />
                          </div>
                          <span className="text-sm font-medium text-primary">AI Storyteller</span>
                        </div>
                        <Card className="bg-primary/5 border-primary/20">
                          <CardContent className="p-3 sm:p-4">
                            <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{message.content}</p>
                            {message.metadata?.effects && (
                              <div className="mt-3 pt-3 border-t border-primary/20">
                                <div className="flex flex-wrap gap-2">
                                  {message.metadata.effects.map((effect: string, i: number) => (
                                    <Badge key={i} variant="outline" className="text-xs">
                                      {effect}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      </div>
                    </div>
                  )}

                  {message.type === 'system' && (
                    <div className="flex justify-center">
                      <Badge variant="secondary" className="text-xs">
                        {message.content}
                      </Badge>
                    </div>
                  )}
                </div>
              ))}

              {aiStatuses.length > 0 && (
                <div className="flex justify-start">
                  <Card className="bg-muted/50 max-w-full sm:max-w-md w-full sm:w-auto">
                    <CardContent className="p-2 sm:p-3">
                      <div className="flex items-center gap-2 mb-2">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        <span className="text-sm font-medium">AI Processing...</span>
                      </div>
                      <div className="space-y-1">
                        {aiStatuses.map((status, i) => (
                          <p key={i} className="text-xs text-muted-foreground italic">
                            {status.message}
                          </p>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Action Input */}
          <div className="border-t bg-card/50 backdrop-blur p-2 sm:p-4">
            <div className="max-w-4xl mx-auto">
              {!hasTurnSubmitted ? (
                <div className="space-y-3">
                  <Textarea
                    placeholder="Describe your character's action..."
                    value={action}
                    onChange={(e) => {
                      setAction(e.target.value);
                      setValidationError(null);
                    }}
                    className="resize-none min-h-20 sm:min-h-24 text-base"
                    disabled={submitTurnMutation.isPending || validateActionMutation.isPending}
                    data-testid="input-turn-action"
                  />
                  {validationError && (
                    <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded p-2" data-testid="text-validation-error">
                      <strong>Invalid Action:</strong> {validationError}
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button
                      onClick={handleSubmit}
                      disabled={submitTurnMutation.isPending || validateActionMutation.isPending || !action.trim()}
                      className="flex-1 min-h-11"
                      data-testid="button-submit-turn"
                    >
                      {validateActionMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          <span>Validating...</span>
                        </>
                      ) : submitTurnMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          <span>Submitting...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 mr-2" />
                          <span>Validate & Submit</span>
                        </>
                      )}
                    </Button>
                    <Button
                      onClick={handleSkip}
                      variant="outline"
                      disabled={submitTurnMutation.isPending}
                      className="sm:w-auto min-h-11"
                      data-testid="button-skip-turn"
                    >
                      <SkipForward className="w-4 h-4 mr-2" />
                      <span>Skip</span>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-muted rounded-lg text-center">
                  <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto mb-2" />
                  <p className="text-sm font-medium">Turn Submitted</p>
                  <p className="text-xs text-muted-foreground">Waiting for other players...</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Stats Sidebar */}
        <div className="w-80 border-l bg-card/30 backdrop-blur overflow-y-auto hidden lg:block">
          <div className="p-4 space-y-4">
            {/* Character Stats */}
            {currentCharacter && (
              <Card data-testid="card-character-stats">
                <CardHeader>
                  <CardTitle className="text-base">{currentCharacter.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{currentCharacter.class}</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {currentCharacter.stats && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">Stats</p>
                      <div className="grid grid-cols-2 gap-2">
                        {Object.entries(currentCharacter.stats).map(([stat, value]: [string, any]) => (
                          <div key={stat} className="p-2 rounded bg-muted/50">
                            <p className="text-xs text-muted-foreground uppercase">{stat}</p>
                            <p className="text-lg font-mono font-bold">{value}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentCharacter.effects && currentCharacter.effects.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">Active Effects</p>
                      <div className="flex flex-wrap gap-1">
                        {currentCharacter.effects.map((effect: any, i: number) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {effect.name || effect}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentCharacter.currentLocation && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">Location</p>
                      <div className="flex items-center gap-2 p-2 rounded bg-muted/50">
                        <MapPin className="w-4 h-4 text-muted-foreground" />
                        <p className="text-sm">{currentCharacter.currentLocation}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Players */}
            <Card data-testid="card-players-list">
              <CardHeader>
                <CardTitle className="text-base">Players</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {players?.map((player: any) => (
                  <div
                    key={player.id}
                    className="flex items-center gap-2 p-2 rounded bg-muted/50"
                    data-testid={`player-status-${player.playerId}`}
                  >
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="text-xs">
                        {player.characterName?.[0] || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{player.characterName}</p>
                    </div>
                    {player.hasTurnSubmitted ? (
                      <Badge className="bg-chart-3 text-xs">Ready</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs">Pending</Badge>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Character Data Viewer Dialog */}
      <Dialog open={characterViewerOpen} onOpenChange={setCharacterViewerOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Character Data</DialogTitle>
            <DialogDescription>
              Complete character file (real-time)
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[60vh] w-full rounded-md border p-4">
            <pre className="text-xs font-mono whitespace-pre-wrap break-words">
              {currentCharacter ? JSON.stringify(currentCharacter, null, 2) : "Loading..."}
            </pre>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}
