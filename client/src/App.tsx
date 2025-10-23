import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeToggle } from "@/components/theme-toggle";
import Home from "@/pages/home";
import Adventures from "@/pages/adventures";
import CreateAdventure from "@/pages/create-adventure";
import CreateCharacter from "@/pages/create-character";
import JoinRoom from "@/pages/join-room";
import CreateRoom from "@/pages/create-room";
import RoomLobby from "@/pages/room-lobby";
import Gameplay from "@/pages/gameplay";
import NotFound from "@/pages/not-found";
import { useEffect } from "react";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/adventures" component={Adventures} />
      <Route path="/create-adventure" component={CreateAdventure} />
      <Route path="/create-character" component={CreateCharacter} />
      <Route path="/join-room" component={JoinRoom} />
      <Route path="/room/create" component={CreateRoom} />
      <Route path="/room/:roomId" component={RoomLobby} />
      <Route path="/game/:roomId" component={Gameplay} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  useEffect(() => {
    // Generate or retrieve player ID for session
    let playerId = sessionStorage.getItem("playerId");
    if (!playerId) {
      playerId = `player_${Math.random().toString(36).substring(2, 15)}`;
      sessionStorage.setItem("playerId", playerId);
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="fixed top-4 right-4 z-50">
          <ThemeToggle />
        </div>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
