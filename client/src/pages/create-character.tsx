import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, ArrowLeft, Sparkles, Save, Edit2 } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export default function CreateCharacter() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const params = new URLSearchParams(window.location.search);
  const adventureId = params.get("adventureId");
  const roomId = params.get("roomId");

  const [characterPrompt, setCharacterPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [character, setCharacter] = useState<any>(null);

  const { data: adventure } = useQuery({
    queryKey: ["/api/adventures", adventureId],
    enabled: !!adventureId,
  });

  const generateMutation = useMutation({
    mutationFn: async (prompt: string) => {
      setIsGenerating(true);
      return apiRequest("POST", "/api/characters/generate", {
        adventureId,
        prompt,
      });
    },
    onSuccess: (data) => {
      setCharacter(data);
      setIsEditing(true);
      setIsGenerating(false);
      toast({
        title: "Character Generated!",
        description: "Review and customize your character before confirming.",
      });
    },
    onError: () => {
      setIsGenerating(false);
      toast({
        title: "Generation Failed",
        description: "Failed to generate character. Please try again.",
        variant: "destructive",
      });
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (characterData: any) => {
      return apiRequest("POST", "/api/characters", characterData);
    },
    onSuccess: async (data) => {
      // If user came from joining a room, assign character and return to lobby
      if (roomId) {
        try {
          await apiRequest("POST", `/api/rooms/${roomId}/character`, {
            characterId: data.id,
          });
          toast({
            title: "Character Saved!",
            description: "Returning to room lobby...",
          });
          setLocation(`/room/${roomId}`);
        } catch (error) {
          toast({
            title: "Error",
            description: "Failed to assign character to room.",
            variant: "destructive",
          });
        }
      } else {
        // New character flow - go to room creation
        toast({
          title: "Character Saved!",
          description: "Your hero is ready for adventure.",
        });
        setLocation(`/room/create?characterId=${data.id}`);
      }
    },
    onError: () => {
      toast({
        title: "Save Failed",
        description: "Failed to save character. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleGenerate = () => {
    if (!characterPrompt.trim()) {
      toast({
        title: "Prompt Required",
        description: "Please describe your character.",
        variant: "destructive",
      });
      return;
    }
    generateMutation.mutate(characterPrompt);
  };

  const handleSave = () => {
    if (!character) return;
    saveMutation.mutate({
      adventureId,
      ...character,
    });
  };

  const updateCharacterField = (field: string, value: any) => {
    setCharacter((prev: any) => ({ ...prev, [field]: value }));
  };

  if (!adventureId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Adventure Required</CardTitle>
            <CardDescription>
              You need to create an adventure first before creating a character.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setLocation("/create-adventure")} className="w-full">
              Create Adventure
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
          <h1 className="font-serif text-4xl font-bold mb-2">Create Character</h1>
          <p className="text-muted-foreground">
            {(adventure as any)?.name ? `For: ${(adventure as any).name}` : "Loading adventure..."}
          </p>
        </div>

        {!character && (
          <Card data-testid="card-character-prompt">
            <CardHeader>
              <CardTitle>Describe Your Hero</CardTitle>
              <CardDescription>
                Tell AI about your character and it will generate a complete profile with stats, skills, and backstory
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="character-prompt">Character Description</Label>
                <Textarea
                  id="character-prompt"
                  placeholder="Example: A brave elven ranger who protects the ancient forests. Skilled with bow and tracking, she has a mysterious past connected to the spirits of the wild..."
                  className="min-h-32 resize-none"
                  value={characterPrompt}
                  onChange={(e) => setCharacterPrompt(e.target.value)}
                  disabled={isGenerating}
                  data-testid="input-character-prompt"
                />
              </div>

              <Button
                onClick={handleGenerate}
                size="lg"
                className="w-full"
                disabled={isGenerating}
                data-testid="button-generate-character"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Generating Character...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 mr-2" />
                    Generate Character
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {character && (
          <div className="space-y-6">
            <Card data-testid="card-character-details">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="font-serif text-2xl mb-2">
                      Character Profile
                    </CardTitle>
                    <CardDescription>
                      {isEditing ? "Customize your character" : "Review your character"}
                    </CardDescription>
                  </div>
                  {!isEditing && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsEditing(true)}
                      data-testid="button-edit-character"
                    >
                      <Edit2 className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input
                      id="name"
                      value={character.name || ""}
                      onChange={(e) => updateCharacterField("name", e.target.value)}
                      disabled={!isEditing}
                      data-testid="input-character-name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="class">Class</Label>
                    <Input
                      id="class"
                      value={character.class || ""}
                      onChange={(e) => updateCharacterField("class", e.target.value)}
                      disabled={!isEditing}
                      data-testid="input-character-class"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <Input
                      id="role"
                      value={character.role || ""}
                      onChange={(e) => updateCharacterField("role", e.target.value)}
                      disabled={!isEditing}
                      data-testid="input-character-role"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Stats</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {character.stats && Object.entries(character.stats).map(([stat, value]: [string, any]) => (
                      <div key={stat} className="p-3 rounded-lg bg-muted/50" data-testid={`stat-${stat}`}>
                        <p className="text-xs text-muted-foreground uppercase mb-1">{stat}</p>
                        <p className="text-2xl font-mono font-bold">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Skills</Label>
                  <div className="flex flex-wrap gap-2">
                    {character.skills && character.skills.map((skill: any, index: number) => (
                      <Badge key={index} variant="secondary" data-testid={`skill-${index}`}>
                        {typeof skill === 'string' ? skill : skill.name}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Abilities</Label>
                  <div className="flex flex-wrap gap-2">
                    {character.abilities && character.abilities.map((ability: any, index: number) => (
                      <Badge key={index} className="bg-primary/10 text-primary hover:bg-primary/20" data-testid={`ability-${index}`}>
                        {typeof ability === 'string' ? ability : ability.name}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="personality">Personality</Label>
                  <Textarea
                    id="personality"
                    value={character.personality || ""}
                    onChange={(e) => updateCharacterField("personality", e.target.value)}
                    disabled={!isEditing}
                    className="resize-none"
                    rows={3}
                    data-testid="input-character-personality"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="backstory">Backstory</Label>
                  <Textarea
                    id="backstory"
                    value={character.backstory || ""}
                    onChange={(e) => updateCharacterField("backstory", e.target.value)}
                    disabled={!isEditing}
                    className="resize-none"
                    rows={4}
                    data-testid="input-character-backstory"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="goals">Goals</Label>
                  <Textarea
                    id="goals"
                    value={character.goals || ""}
                    onChange={(e) => updateCharacterField("goals", e.target.value)}
                    disabled={!isEditing}
                    className="resize-none"
                    rows={2}
                    data-testid="input-character-goals"
                  />
                </div>

                <div className="pt-4 border-t flex gap-3">
                  {isEditing && (
                    <Button
                      variant="outline"
                      onClick={() => setIsEditing(false)}
                      data-testid="button-cancel-edit"
                    >
                      Cancel Edit
                    </Button>
                  )}
                  <Button
                    onClick={handleSave}
                    size="lg"
                    className="flex-1"
                    disabled={saveMutation.isPending}
                    data-testid="button-save-character"
                  >
                    {saveMutation.isPending ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-5 h-5 mr-2" />
                        Confirm Character
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
