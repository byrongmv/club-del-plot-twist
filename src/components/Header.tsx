import { Moon, Bell, ChevronDown } from "lucide-react";
import SearchBox from "@/components/SearchBox";

export default function Header() {
  return (
    <header className="flex h-20 items-center justify-between border-b border-line px-8">
      <SearchBox />

      <div className="flex items-center gap-6">
        <Moon
          size={20}
          className="text-sand transition-colors duration-300 hover:text-cream"
        />
        <Bell
          size={20}
          className="text-sand transition-colors duration-300 hover:text-cream"
        />
        <div className="flex items-center gap-2">
          <div className="flex h-[34px] w-[34px] items-center justify-center rounded-full border border-line bg-surface text-cream">
            M
          </div>
          <span className="text-sm text-cream">Meli</span>
          <ChevronDown
            size={16}
            className="text-sand transition-colors duration-300 hover:text-cream"
          />
        </div>
      </div>
    </header>
  );
}
