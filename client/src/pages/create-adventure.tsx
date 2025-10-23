import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Sparkles, Loader2, CheckCircle2, ArrowLeft, ChevronDown, ChevronRight } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

interface GenerationStatus {
  component: string;
  status: 'pending' | 'generating' | 'complete';
  message: string;
}

export default function CreateAdventure() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [prompt, setPrompt] = useState("");
  const [generationStatuses, setGenerationStatuses] = useState<GenerationStatus[]>([]);
  const [progress, setProgress] = useState(0);
  const [adventureId, setAdventureId] = useState<string | null>(null);
  const [generatedAdventure, setGeneratedAdventure] = useState<any>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const createMutation = useMutation({
    mutationFn: async (adventurePrompt: string) => {
      return apiRequest("POST", "/api/adventures", { prompt: adventurePrompt });
    },
    onSuccess: (data) => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setAdventureId(data.id);
      setGeneratedAdventure(data);
      toast({
        title: "Adventure Created!",
        description: "Your world is ready. Create a character to begin your quest.",
      });
    },
    onError: (error: any) => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setGenerationStatuses([]);
      setProgress(0);
      toast({
        title: "Creation Failed",
        description: error.message || "Failed to generate adventure. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleCreate = () => {
    if (!prompt.trim()) {
      toast({
        title: "Prompt Required",
        description: "Please describe your adventure world.",
        variant: "destructive",
      });
      return;
    }

    const components = [
      "World & Map",
      "Lore & History",
      "Rules & Logic",
      "Timeline & Time Flow",
      "Environment Systems",
      "NPCs & Characters",
      "Creatures & Entities",
      "Items & Equipment",
      "Events & Quests",
      "Threats & Challenges",
      "Interaction System",
      "AI Story Engine",
    ];

    const statuses: GenerationStatus[] = components.map(comp => ({
      component: comp,
      status: 'pending',
      message: `Waiting to generate ${comp}...`,
    }));
    setGenerationStatuses(statuses);

    // Clear any existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    // Simulate progressive generation
    let currentIndex = 0;
    intervalRef.current = setInterval(() => {
      setGenerationStatuses(prev => {
        if (currentIndex >= prev.length) {
          // Stop if we've gone beyond the array
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
          return prev;
        }

        const updated = [...prev];
        
        // Mark previous as complete
        if (currentIndex > 0 && updated[currentIndex - 1]) {
          updated[currentIndex - 1].status = 'complete';
          updated[currentIndex - 1].message = `${updated[currentIndex - 1].component} complete`;
        }
        
        // Mark current as generating
        if (updated[currentIndex]) {
          updated[currentIndex].status = 'generating';
          updated[currentIndex].message = `Generating ${updated[currentIndex].component}...`;
        }
        
        return updated;
      });
      
      setProgress(Math.round(((currentIndex + 1) / components.length) * 100));
      currentIndex++;
      
      // Stop when we reach the end
      if (currentIndex >= components.length) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }
    }, 800);

    createMutation.mutate(prompt);
  };

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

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
            Back to Home
          </Button>
          <h1 className="font-serif text-4xl font-bold mb-2">Create Adventure</h1>
          <p className="text-muted-foreground">
            Describe your world and let AI generate a complete adventure realm
          </p>
        </div>

        {!createMutation.isPending && !adventureId && (
          <Card data-testid="card-adventure-prompt">
            <CardHeader>
              <CardTitle>Describe Your World</CardTitle>
              <CardDescription>
                Enter a story prompt and the AI will generate a complete adventure with world, lore, NPCs, items, quests, and more
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="prompt">Adventure Prompt</Label>
                <Textarea
                  id="prompt"
                  placeholder="Example: A dark fantasy world where an ancient evil awakens in the forgotten depths beneath a once-peaceful kingdom. Magic is rare and dangerous, and heroes must navigate political intrigue while battling corrupted creatures..."
                  className="min-h-48 resize-none"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  data-testid="input-adventure-prompt"
                />
                <p className="text-sm text-muted-foreground">
                  Tip: Be specific about setting, tone, magic systems, and key themes
                </p>
              </div>

              <Button
                onClick={handleCreate}
                size="lg"
                className="w-full"
                data-testid="button-generate-adventure"
              >
                <Sparkles className="w-5 h-5 mr-2" />
                Generate Adventure
              </Button>
            </CardContent>
          </Card>
        )}

        {createMutation.isPending && (
          <div className="space-y-6">
            <Card data-testid="card-generation-progress">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating Adventure
                </CardTitle>
                <CardDescription>
                  AI is creating your world... This may take a minute
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-mono">{progress}%</span>
                  </div>
                  <Progress value={progress} />
                </div>

                <div className="space-y-2">
                  {generationStatuses.map((status, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 p-3 rounded-lg bg-muted/50"
                      data-testid={`status-${status.component.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                    >
                      {status.status === 'complete' && (
                        <CheckCircle2 className="w-5 h-5 text-chart-3 flex-shrink-0" />
                      )}
                      {status.status === 'generating' && (
                        <Loader2 className="w-5 h-5 text-primary animate-spin flex-shrink-0" />
                      )}
                      {status.status === 'pending' && (
                        <div className="w-5 h-5 rounded-full border-2 border-border flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{status.component}</p>
                        <p className="text-sm text-muted-foreground truncate italic">{status.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {adventureId && generatedAdventure && (
          <div className="space-y-6">
            <Card className="border-chart-3" data-testid="card-adventure-complete">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="font-serif text-2xl mb-2">
                      {generatedAdventure.name || "Your Adventure"}
                    </CardTitle>
                    <CardDescription>
                      Adventure created successfully! Review the details below.
                    </CardDescription>
                  </div>
                  <CheckCircle2 className="w-8 h-8 text-chart-3" />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {['world', 'lore', 'rules', 'npcs', 'items', 'quests'].map((section) => (
                    <Collapsible
                      key={section}
                      open={openSections[section]}
                      onOpenChange={() => toggleSection(section)}
                    >
                      <CollapsibleTrigger className="flex items-center justify-between w-full p-4 rounded-lg bg-muted/50 hover-elevate" data-testid={`toggle-${section}`}>
                        <span className="font-medium capitalize">{section}</span>
                        {openSections[section] ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </CollapsibleTrigger>
                      <CollapsibleContent className="p-4 mt-2 rounded-lg bg-card border">
                        <pre className="text-sm whitespace-pre-wrap font-mono">
                          {generatedAdventure[section] 
                            ? JSON.stringify(generatedAdventure[section], null, 2)
                            : 'No data available'}
                        </pre>
                      </CollapsibleContent>
                    </Collapsible>
                  ))}
                </div>

                <div className="pt-4 border-t">
                  <Button
                    onClick={() => setLocation(`/create-character?adventureId=${adventureId}`)}
                    size="lg"
                    className="w-full"
                    data-testid="button-create-character"
                  >
                    Create Character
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
