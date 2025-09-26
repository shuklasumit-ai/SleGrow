import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Building, Users, Target, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface SearchResult {
  id: number;
  title: string;
  subtitle: string;
  type: 'account' | 'contact' | 'lead';
  icon: React.ComponentType<{ className?: string }>;
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch search results when query changes
  const { data: searchResults = [], isLoading } = useQuery({
    queryKey: ["/api/global-search", debouncedQuery],
    queryFn: async () => {
      if (debouncedQuery.length < 2) return [];
      
      const response = await fetch(`/api/global-search?q=${encodeURIComponent(debouncedQuery)}`);
      if (!response.ok) throw new Error('Search failed');
      return response.json();
    },
    enabled: debouncedQuery.length >= 2,
  });

  const handleResultClick = (result: SearchResult) => {
    setOpen(false);
    setSearchQuery("");
    
    // Navigate to the appropriate page
    switch (result.type) {
      case 'account':
        window.location.href = `/accounts?id=${result.id}`;
        break;
      case 'contact':
        window.location.href = `/contacts?id=${result.id}`;
        break;
      case 'lead':
        window.location.href = `/leads?id=${result.id}`;
        break;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'account': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'contact': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'lead': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'account': return 'Account';
      case 'contact': return 'Contact';
      case 'lead': return 'Lead';
      default: return type;
    }
  };

  return (
    <div className="hidden md:block w-96 relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search Accounts, Contacts, Leads..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            // Delay closing to allow for clicks on results
            setTimeout(() => setOpen(false), 200);
          }}
          className="pl-10 bg-gray-50 dark:bg-gray-800 w-full"
        />
      </div>
      
      {open && (searchQuery.length >= 2 || isLoading) && (
        <div className="absolute top-full left-0 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg mt-1 max-h-96 overflow-y-auto z-50">
          <div className="p-2">
            {searchQuery.length < 2 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">
                Type at least 2 characters to search...
              </div>
            ) : isLoading ? (
              <div className="py-6 text-center text-sm text-muted-foreground">
                Searching...
              </div>
            ) : searchResults.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">
                No results found for "{searchQuery}"
              </div>
            ) : (
              <>
                {/* Group results by type */}
                {['account', 'contact', 'lead'].map((type) => {
                  const results = searchResults.filter((r: SearchResult) => r.type === type);
                  if (results.length === 0) return null;

                  return (
                    <div key={type} className="mb-4">
                      <div className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        {getTypeLabel(type)}s
                      </div>
                      {results.map((result: SearchResult) => (
                        <div
                          key={`${result.type}-${result.id}`}
                          onClick={() => handleResultClick(result)}
                          className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 rounded-md"
                        >
                          <div className={`p-2 rounded-lg ${type === 'account' ? 'bg-blue-100 dark:bg-blue-900' : type === 'contact' ? 'bg-green-100 dark:bg-green-900' : 'bg-orange-100 dark:bg-orange-900'}`}>
                            {type === 'account' ? (
                              <Building className={`h-4 w-4 ${type === 'account' ? 'text-blue-600 dark:text-blue-400' : ''}`} />
                            ) : type === 'contact' ? (
                              <Users className={`h-4 w-4 ${type === 'contact' ? 'text-green-600 dark:text-green-400' : ''}`} />
                            ) : (
                              <Target className={`h-4 w-4 ${type === 'lead' ? 'text-orange-600 dark:text-orange-400' : ''}`} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-medium truncate">{result.title}</span>
                              <Badge variant="outline" className={`text-xs ${getTypeColor(type)}`}>
                                {getTypeLabel(type)}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground truncate">
                              {result.subtitle}
                            </p>
                          </div>
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        </div>
                      ))}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}