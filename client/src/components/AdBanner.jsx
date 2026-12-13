import { useEffect, useRef } from 'react';

const AD_CONTAINER_ID = 'container-c5b1e93784227922aa71e50df667f237';
const AD_SCRIPT_SRC = 'https://bicea.org/21/c5b1e93784227922aa71e50df667f237';

export default function AdBanner({ className = '' }) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    host.innerHTML = '';

    const container = document.createElement('div');
    container.id = AD_CONTAINER_ID;

    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('fetchpriority', 'high');
    script.setAttribute('data-cfasync', 'false');
    script.src = AD_SCRIPT_SRC;

    host.appendChild(container);
    host.appendChild(script);

    return () => {
      host.innerHTML = '';
    };
  }, []);

  return (
    <div
      ref={hostRef}
      className={`min-h-[60px] w-full overflow-hidden rounded-xl border border-white/10 bg-black/30 p-2 ${className}`}
    />
  );
}

const BANNER_320X50_HTML = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:transparent;display:flex;justify-content:center;align-items:center;overflow:hidden;">
    <script>
      atOptions = {
        'key' : '5275d597239ba96b4d626d9cdbd1b4bc',
        'format' : 'iframe',
        'height' : 50,
        'width' : 320,
        'params' : {}
      };
    </script>
    <script data-cfasync="false" src="https://bicea.org/22/5275d597239ba96b4d626d9cdbd1b4bc"></script>
  </body>
</html>`;

export function Banner320x50({ className = '' }) {
  return (
    <div className={`flex w-full justify-center overflow-hidden ${className}`}>
      <iframe
        title="Sponsored Banner"
        srcDoc={BANNER_320X50_HTML}
        width={320}
        height={50}
        scrolling="no"
        frameBorder="0"
        className="h-[50px] w-[320px] max-w-full rounded-lg border-0 bg-transparent"
      />
    </div>
  );
}
