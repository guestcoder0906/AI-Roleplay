import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function JoinRoom() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [roomCode, setRoomCode] = useState("");

  const joinMutation = useMutation({
    mutationFn: async (code: string) => {
      return apiRequest("POST", "/api/rooms/join", { code: code.toUpperCase() });
    },
    onSuccess: (data) => {
      setLocation(`/room/${data.roomId}`);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Join",
        description: error.message || "Room not found or is full.",
        variant: "destructive",
      });
    },
  });

  const handleJoin = () => {
    const code = roomCode.trim().toUpperCase();
    if (code.length !== 6) {
      toast({
        title: "Invalid Code",
        description: "Room code must be 6 characters.",
        variant: "destructive",
      });
      return;
    }
    joinMutation.mutate(code);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => setLocation("/")}
            className="mb-4"
            data-testid="button-back-home"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
          <h1 className="font-serif text-4xl font-bold mb-2">Join Room</h1>
          <p className="text-muted-foreground">
            Enter a room code to join an existing adventure
          </p>
        </div>

        <Card data-testid="card-join-room">
          <CardHeader>
            <CardTitle>Room Code</CardTitle>
            <CardDescription>
              Ask the host for the 6-character room code
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="room-code">Enter Code</Label>
              <Input
                id="room-code"
                placeholder="ABC123"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                maxLength={6}
                className="font-mono text-2xl text-center tracking-widest"
                data-testid="input-room-code"
              />
            </div>

            <Button
              onClick={handleJoin}
              size="lg"
              className="w-full"
              disabled={joinMutation.isPending || roomCode.length !== 6}
              data-testid="button-join-room"
            >
              <Users className="w-5 h-5 mr-2" />
              {joinMutation.isPending ? "Joining..." : "Join Room"}
            </Button>
          </CardContent>
        </Card>

        <div className="mt-8 text-center">
          <p className="text-muted-foreground mb-4">Don't have a room code?</p>
          <Button
            variant="outline"
            onClick={() => setLocation("/create-adventure")}
            data-testid="button-create-own-adventure"
          >
            Create Your Own Adventure
          </Button>
        </div>
      </div>
    </div>
  );
}
