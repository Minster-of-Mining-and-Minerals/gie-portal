import SectionPage, { sectionMetadata, type SectionRouteProps } from "@/components/pages/gie-section/SectionPage";

export const generateMetadata = (props: SectionRouteProps) => sectionMetadata("research", props);

export default function Page(props: SectionRouteProps) {
  return <SectionPage sectionKey="research" {...props} />;
}
