import Container from "@/components/Container";
import Reveal from "@/components/Reveal";
import SectionHeading from "@/components/SectionHeading";
import type { SenioContent } from "@/lib/cms/types";

/**
 * 현장 운영 영상. 적용 가능 기관 표 바로 위에서 소리 없이 자동 재생됩니다(브라우저는 음소거일 때만 자동 재생을 허용).
 * youtubeId 가 없으면 그리지 않습니다.
 */
export default function SenioVideo({ data }: { data: SenioContent["video"] }) {
  if (!data.youtubeId) return null;
  const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(data.youtubeId)}?autoplay=1&mute=1&rel=0&modestbranding=1&playsinline=1`;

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
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        </Reveal>

        {data.caseText && (
          <p className="t-body mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
            {data.caseLabel && (
              <span className="rounded-full bg-primary-soft px-3 py-1 text-[14px] font-bold text-primary">{data.caseLabel}</span>
            )}
            <span>{data.caseText}</span>
          </p>
        )}
      </Container>
    </section>
  );
}
