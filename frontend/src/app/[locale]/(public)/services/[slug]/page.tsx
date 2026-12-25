import SectionPage, { sectionMetadata, type SectionRouteProps } from "@/components/pages/gie-section/SectionPage";

export const generateMetadata = (props: SectionRouteProps) => sectionMetadata("services", props);

export default function Page(props: SectionRouteProps) {
  return <SectionPage sectionKey="services" {...props} />;
}
