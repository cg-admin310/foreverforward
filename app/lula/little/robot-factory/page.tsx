import { Factory } from "@/components/lula/little/factory/factory";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/robot-factory");

export default function RobotFactoryPage() {
  return <Factory />;
}
