import Container from "@/components/Container";
import Reveal from "@/components/Reveal";
import SectionHeading from "@/components/SectionHeading";
import type { SenioContent } from "@/lib/cms/types";

/** 현장 운영 영상. 문의(CTA) 바로 앞에서 실제 운영 모습을 보여 줍니다. youtubeId 가 없으면 그리지 않습니다. */
export default function SenioVideo({ data }: { data: SenioContent["video"] }) {
  if (!data.youtubeId) return null;
  const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(data.youtubeId)}?rel=0&modestbranding=1&playsinline=1`;

  return (
    <section className="section bg-white">
      <Container>
        <SectionHeading eyebrow={data.eyebrow} title={data.title} lead={data.lead || undefined} />

        <Reveal delay={100} className="mt-12 overflow-hidden rounded-[20px] bg-black shadow-sm">
          <div className="relative aspect-video w-full">
            <iframe
              className="absolute inset-0 h-full w-full"
              src={src}
              title={data.videoTitle}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
