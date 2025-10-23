import { useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function CreateRoom() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const params = new URLSearchParams(window.location.search);
  const characterId = params.get("characterId");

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
      setLocation("/");
    },
  });

  useEffect(() => {
    if (!characterId) {
      toast({
        title: "Character Required",
        description: "You need to create a character first.",
        variant: "destructive",
      });
      setLocation("/create-adventure");
      return;
    }
    createRoomMutation.mutate();
  }, []);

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
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
        </CardContent>
      </Card>
    </div>
  );
}
