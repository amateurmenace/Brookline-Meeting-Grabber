/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { format, subDays } from "date-fns";
import { Calendar as CalendarIcon, Download, ExternalLink, Search, Copy, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

interface CivicEvent {
  id: number;
  eventName: string;
  eventDate: string;
  categoryName: string;
  externalMediaUrl: string;
}

export default function App() {
  const [startDate, setStartDate] = useState<Date>(subDays(new Date(), 30));
  const [endDate, setEndDate] = useState<Date>(new Date());
  const [events, setEvents] = useState<CivicEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const startStr = startDate.toISOString().split("T")[0] + "T00:00:00Z";
      const endStr = endDate.toISOString().split("T")[0] + "T23:59:59Z";
      
      let url = `https://brooklinema.api.civicclerk.com/v1/events?$filter=eventDate ge ${startStr} and eventDate le ${endStr}`;
      let allEvents: any[] = [];
      
      while (url) {
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error("Failed to fetch events from CivicClerk API");
        }
        const data = await res.json();
        allEvents = allEvents.concat(data.value);
        url = data['@odata.nextLink'];
      }
      
      const zoomEvents = allEvents.filter(
        (e: any) => e.externalMediaUrl && e.externalMediaUrl.toLowerCase().includes("zoom")
      );
      
      // Sort by date descending
      zoomEvents.sort((a: any, b: any) => new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime());
      
      setEvents(zoomEvents);
    } catch (err: any) {
      setError(err.message || "An error occurred while fetching events.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const copyAllLinks = () => {
    const links = events.map(e => e.externalMediaUrl).join("\n");
    navigator.clipboard.writeText(links);
    alert("Copied " + events.length + " Zoom links to clipboard!");
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Brookline Meeting Videos
            </h1>
            <p className="text-slate-500 mt-1">
              Search and download Zoom recordings of public meetings from the Town of Brookline.
            </p>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Search Meetings</CardTitle>
            <CardDescription>
              Select a date range to find meetings with Zoom video recordings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4 items-end">
              <div className="flex flex-col gap-2 w-full sm:w-auto">
                <label className="text-sm font-medium">Start Date</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full sm:w-[240px] justify-start text-left font-normal",
                        !startDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {startDate ? format(startDate, "PPP") : <span>Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={startDate}
                      onSelect={(date) => date && setStartDate(date)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="flex flex-col gap-2 w-full sm:w-auto">
                <label className="text-sm font-medium">End Date</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full sm:w-[240px] justify-start text-left font-normal",
                        !endDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {endDate ? format(endDate, "PPP") : <span>Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={endDate}
                      onSelect={(date) => date && setEndDate(date)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <Button 
                onClick={fetchEvents} 
                disabled={loading}
                className="w-full sm:w-auto"
              >
                {loading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Search className="mr-2 h-4 w-4" />
                )}
                Search
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle>Results</CardTitle>
              <CardDescription>
                Found {events.length} meeting{events.length !== 1 && "s"} with Zoom recordings.
              </CardDescription>
            </div>
            {events.length > 0 && (
              <Button variant="outline" size="sm" onClick={copyAllLinks}>
                <Copy className="mr-2 h-4 w-4" />
                Copy All Links
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {error ? (
              <div className="p-4 text-sm text-red-500 bg-red-50 rounded-md">
                {error}
              </div>
            ) : events.length === 0 && !loading ? (
              <div className="text-center py-12 text-slate-500">
                No Zoom recordings found for the selected date range.
              </div>
            ) : (
              <div className="rounded-md border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Meeting Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-24 text-center">
                          <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-300" />
                        </TableCell>
                      </TableRow>
                    ) : (
                      events.map((event) => (
                        <TableRow key={event.id}>
                          <TableCell className="font-medium">
                            {event.eventName}
                          </TableCell>
                          <TableCell>{event.categoryName}</TableCell>
                          <TableCell>
                            {format(new Date(event.eventDate), "MMM d, yyyy h:mm a")}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="secondary"
                              size="sm"
                              asChild
                            >
                              <a
                                href={event.externalMediaUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink className="mr-2 h-4 w-4" />
                                Open Zoom
                              </a>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
            
            {events.length > 0 && (
              <div className="mt-4 p-4 bg-blue-50 text-blue-800 text-sm rounded-md flex items-start gap-3">
                <Download className="h-5 w-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold mb-1">How to download these videos:</p>
                  <p>
                    Due to Zoom's security restrictions, videos cannot be downloaded automatically in the background by this app. 
                    To save a video to your computer:
                  </p>
                  <ol className="list-decimal ml-5 mt-2 space-y-1">
                    <li>Click <strong>Open Zoom</strong> to view the recording.</li>
                    <li>Look for the <strong>Download</strong> button in the top right corner of the Zoom video player.</li>
                    <li>Alternatively, you can <strong>Copy All Links</strong> and use a download manager tool like <code>yt-dlp</code> if you prefer a command-line approach.</li>
                  </ol>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

