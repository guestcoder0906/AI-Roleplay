import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, Users, Wand2, BookOpen, Swords, ScrollText } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-background to-accent/20" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
          <div className="text-center space-y-8">
            <div className="space-y-4">
              <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight">
                <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
                  AI Roleplay
                </span>
              </h1>
              <p className="text-xl sm:text-2xl text-muted-foreground max-w-3xl mx-auto">
                Create AI-generated fantasy adventures, build unique characters, and embark on multiplayer story-driven quests
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link href="/create-adventure">
                <Button size="lg" className="w-full sm:w-auto" data-testid="button-create-adventure">
                  <Wand2 className="w-5 h-5 mr-2" />
                  Create Adventure
                </Button>
              </Link>
              <Link href="/adventures">
                <Button size="lg" variant="outline" className="w-full sm:w-auto" data-testid="button-adventures">
                  <BookOpen className="w-5 h-5 mr-2" />
                  My Adventures
                </Button>
              </Link>
              <Link href="/join-room">
                <Button size="lg" variant="outline" className="w-full sm:w-auto" data-testid="button-join-room">
                  <Users className="w-5 h-5 mr-2" />
                  Join Room
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="text-center mb-16">
          <h2 className="font-serif text-3xl sm:text-4xl font-bold mb-4">Epic Adventures Await</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Powered by Gemini 2.5 Flash AI, every adventure is unique and dynamically generated
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="hover-elevate transition-all" data-testid="card-feature-world-gen">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <CardTitle>AI World Generation</CardTitle>
              <CardDescription>
                Generate complete fantasy realms with lore, NPCs, items, quests, and dynamic environments
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover-elevate transition-all" data-testid="card-feature-characters">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-accent/10 flex items-center justify-center mb-4">
                <ScrollText className="w-6 h-6 text-accent-foreground" />
              </div>
              <CardTitle>Dynamic Characters</CardTitle>
              <CardDescription>
                Create heroes with unique stats, abilities, and backstories. Every choice shapes your journey
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover-elevate transition-all" data-testid="card-feature-multiplayer">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-chart-3/10 flex items-center justify-center mb-4">
                <Users className="w-6 h-6 text-chart-3" />
              </div>
              <CardTitle>Multiplayer Quests</CardTitle>
              <CardDescription>
                Team up with friends in turn-based adventures with real-time AI storytelling
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover-elevate transition-all" data-testid="card-feature-effects">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-chart-4/10 flex items-center justify-center mb-4">
                <Swords className="w-6 h-6 text-chart-4" />
              </div>
              <CardTitle>Hardcoded Effects</CardTitle>
              <CardDescription>
                Every item, location, and NPC has dynamic effects that automatically influence your stats and story
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover-elevate transition-all" data-testid="card-feature-checks">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-chart-5/10 flex items-center justify-center mb-4">
                <BookOpen className="w-6 h-6 text-chart-5" />
              </div>
              <CardTitle>Dynamic Checks</CardTitle>
              <CardDescription>
                AI evaluates conditions after each turn, applying effects and advancing the story intelligently
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover-elevate transition-all" data-testid="card-feature-persistent">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <Wand2 className="w-6 h-6 text-primary" />
              </div>
              <CardTitle>Persistent Worlds</CardTitle>
              <CardDescription>
                All progress, characters, and world changes are saved permanently for ongoing campaigns
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>

      {/* How It Works Section */}
      <div className="bg-card/50 border-y">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="text-center mb-16">
            <h2 className="font-serif text-3xl sm:text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Three simple steps to begin your epic adventure
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-2xl font-bold mx-auto">
                1
              </div>
              <h3 className="font-serif text-xl font-semibold">Create Adventure</h3>
              <p className="text-muted-foreground">
                Describe your world and let AI generate a complete adventure with NPCs, items, and quests
              </p>
            </div>

            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-accent text-accent-foreground flex items-center justify-center text-2xl font-bold mx-auto">
                2
              </div>
              <h3 className="font-serif text-xl font-semibold">Build Character</h3>
              <p className="text-muted-foreground">
                Create your hero with AI assistance, customize stats, and prepare for adventure
              </p>
            </div>

            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-chart-3 text-white flex items-center justify-center text-2xl font-bold mx-auto">
                3
              </div>
              <h3 className="font-serif text-xl font-semibold">Play Together</h3>
              <p className="text-muted-foreground">
                Join multiplayer rooms, submit turns, and watch your story unfold with dynamic AI responses
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 text-center">
        <div className="max-w-2xl mx-auto space-y-6">
          <h2 className="font-serif text-3xl sm:text-4xl font-bold">Ready to Begin Your Quest?</h2>
          <p className="text-lg text-muted-foreground">
            Create your first AI-generated adventure and invite friends to join your party
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/create-adventure">
              <Button size="lg" className="w-full sm:w-auto" data-testid="button-create-adventure-cta">
                <Sparkles className="w-5 h-5 mr-2" />
                Start Creating
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
