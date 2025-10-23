import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Home, Sparkles } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background">
      <div className="text-center px-4">
        <div className="mb-8">
          <Sparkles className="w-20 h-20 mx-auto text-primary mb-4" />
          <h1 className="font-serif text-6xl font-bold mb-4">404</h1>
          <p className="text-xl text-muted-foreground mb-2">This realm doesn't exist</p>
          <p className="text-sm text-muted-foreground">
            The page you're looking for has been lost to the void
          </p>
        </div>
        <Link href="/">
          <Button size="lg" data-testid="button-home">
            <Home className="w-5 h-5 mr-2" />
            Return Home
          </Button>
        </Link>
      </div>
    </div>
  );
}
