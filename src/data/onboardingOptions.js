import {
  Atom,
  BookOpen,
  Bot,
  Briefcase,
  Camera,
  Car,
  Code2,
  Coffee,
  Compass,
  Cpu,
  Dumbbell,
  Film,
  Flame,
  Gamepad2,
  Heart,
  Laptop,
  Mic,
  Mountain,
  Music,
  Palette,
  PenTool,
  Plane,
  Rocket,
  Shirt,
  Trophy,
  Users,
  Utensils,
  Zap,
} from "lucide-react";

export const INTEREST_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "tech", label: "Tech & Build" },
  { id: "creative", label: "Creative & Media" },
  { id: "lifestyle", label: "Lifestyle & Fun" },
  { id: "sports", label: "Sports & Outdoors" },
];

export const INTEREST_ITEMS = [
  { label: "Technology", category: "tech", icon: Cpu },
  { label: "Programming", category: "tech", icon: Code2 },
  { label: "Artificial Intelligence", category: "tech", icon: Bot },
  { label: "Startups", category: "tech", icon: Rocket },
  { label: "Entrepreneurship", category: "tech", icon: Briefcase },
  { label: "Science", category: "tech", icon: Atom },
  { label: "Hackathons", category: "tech", icon: Laptop },

  { label: "Music", category: "creative", icon: Music },
  { label: "Movies", category: "creative", icon: Film },
  { label: "Photography", category: "creative", icon: Camera },
  { label: "Design", category: "creative", icon: PenTool },
  { label: "Art", category: "creative", icon: Palette },
  { label: "Anime", category: "creative", icon: Palette },
  { label: "Podcasts", category: "creative", icon: Mic },

  { label: "Travel", category: "lifestyle", icon: Plane },
  { label: "Food", category: "lifestyle", icon: Utensils },
  { label: "Coffee", category: "lifestyle", icon: Coffee },
  { label: "Reading", category: "lifestyle", icon: BookOpen },
  { label: "Gaming", category: "lifestyle", icon: Gamepad2 },
  { label: "Fashion", category: "lifestyle", icon: Shirt },
  { label: "Dance", category: "lifestyle", icon: Flame },

  { label: "Fitness", category: "sports", icon: Dumbbell },
  { label: "Sports", category: "sports", icon: Trophy },
  { label: "Cricket", category: "sports", icon: Trophy },
  { label: "Football", category: "sports", icon: Trophy },
  { label: "Nature", category: "sports", icon: Mountain },
  { label: "Cars", category: "sports", icon: Car },
];

export const GOAL_OPTIONS = [
  {
    id: "friends",
    label: "Make New Friends",
    description: "Meet people nearby with similar interests and energy.",
    icon: Users,
  },
  {
    id: "build",
    label: "Study & Build Partners",
    description: "Find teammates for projects, hackathons, or study sprints.",
    icon: Laptop,
  },
  {
    id: "creative",
    label: "Creative Collabs",
    description: "Jam on music, photography, design, or side creations.",
    icon: Palette,
  },
  {
    id: "network",
    label: "Founders & Networking",
    description: "Connect with ambitious builders, founders, and peers.",
    icon: Rocket,
  },
  {
    id: "dating",
    label: "Dating & Spark",
    description: "Meet someone who genuinely clicks with your vibe.",
    icon: Heart,
  },
];

export const VIBE_OPTIONS = [
  {
    id: "chill",
    label: "Chill & Low-key",
    tagline: "Coffee walks, playlists, zero pressure",
    icon: Coffee,
  },
  {
    id: "outgoing",
    label: "Spontaneous & Social",
    tagline: "Always down for plans, events, and adventures",
    icon: Zap,
  },
  {
    id: "deep",
    label: "Deep Conversations",
    tagline: "Late-night talks, ideas, books, and films",
    icon: BookOpen,
  },
  {
    id: "builder",
    label: "Always Building",
    tagline: "Shipping projects, sharing goals, leveling up",
    icon: Flame,
  },
];

export const DISCOVERY_SCOPES = [
  {
    id: "campus",
    label: "Same College / Org",
    description: "People from your campus or workplace",
    icon: BookOpen,
  },
  {
    id: "nearby",
    label: "Nearby City",
    description: "People in your local area",
    icon: Compass,
  },
  {
    id: "open",
    label: "Open to Everyone",
    description: "No location preference",
    icon: BookOpen,
  },
];

export const PROMPT_QUESTIONS = [
  "Best way to spend a Sunday is...",
  "Currently obsessed with...",
  "Ask me about...",
  "My ideal first hangout is...",
];
