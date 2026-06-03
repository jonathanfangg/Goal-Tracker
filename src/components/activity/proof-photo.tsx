import { Lightbox } from "@/components/ui/lightbox";

type ProofPhotoProps = {
  alt: string;
  url: string | null;
};

export function ProofPhoto({ alt, url }: ProofPhotoProps) {
  if (!url) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-md bg-violet-200 px-3 text-center text-sm font-medium text-violet-900">
        Proof unavailable
      </div>
    );
  }

  return (
    <Lightbox
      label={alt}
      trigger={
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt={alt} className="h-full w-full object-cover" src={url} />
          <span className="sr-only">Enlarge photo</span>
        </>
      }
      triggerClassName="block aspect-square w-full overflow-hidden rounded-md bg-violet-200 transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-800"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt={alt}
        className="mx-auto max-h-[85vh] rounded-md object-contain"
        src={url}
      />
    </Lightbox>
  );
}
