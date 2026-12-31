import { WeatherMachine } from "@/components/lula/little/weather/weather";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/weather-machine");

export default function WeatherMachinePage() {
  return <WeatherMachine />;
}
