export default function LandingSymbols() {
  return (
    <svg class="svg-defs" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <symbol id="logo" viewBox="0 0 34 34">
          <circle cx="17" cy="17" r="15.4" />
          <path d="M17 1.6a7.7 7.7 0 0 0 0 15.4 7.7 7.7 0 1 1 0 15.4" />
          <circle cx="17" cy="9.3" r="1.65" fill="currentColor" stroke="none" />
          <path
            d="m17 21 1.1 2.6 2.5 1.1-2.5 1-1.1 2.8-1.1-2.8-2.5-1 2.5-1.1z"
            stroke="none"
            fill="currentColor"
          />
        </symbol>
        <symbol id="book" viewBox="0 0 24 24">
          <path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15" />
          <path d="M18 4v7l-1.6-1.5L15 11V5" />
        </symbol>
        <symbol id="arr" viewBox="0 0 28 24">
          <path d="M1 12h25m-7-6 7 6-7 6" />
        </symbol>
        <symbol id="chev" viewBox="0 0 22 16">
          <path d="M2 4.5 11 12l9-7.5" />
        </symbol>
        <symbol id="play" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10.4" />
          <path d="m10 8 6 4-6 4z" fill="currentColor" stroke="none" />
        </symbol>
        <symbol id="pause" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10.4" />
          <path d="M10 8.5v7m4-7v7" stroke-width="1.8" />
        </symbol>
        <symbol id="ring" viewBox="0 0 80 80">
          <g opacity=".52" stroke-width=".8">
            <circle cx="40" cy="40" r="33" />
            <circle cx="40" cy="40" r="36.5" stroke-dasharray="1 3.78" />
            <path d="M0 40h6m68 0h6M40 0v6m0 68v6" />
          </g>
          <path
            fill="currentColor"
            stroke="none"
            d="M5 37 8 40 5 43 2 40zm70 0 3 3-3 3-3-3zM40 2l3 3-3 3-3-3zm0 70 3 3-3 3-3-3z"
          />
        </symbol>
        <symbol id="qimen" viewBox="0 0 80 80">
          <use href="#ring" />
          <path d="M21 21h38v38H21zM33.7 21v38m12.6 0V21M21 33.7h38m0 12.6H21" />
          <path
            d="m40 12 28 28-28 28-28-28z"
            opacity=".56"
            stroke-width=".85"
          />
          <g fill="currentColor" stroke="none">
            <path d="M40 34.5Q41 39 45.5 40 41 41 40 45.5 39 41 34.5 40 39 39 40 34.5Z" />
            <circle cx="27.3" cy="27.3" r="1.65" />
            <circle cx="52.7" cy="52.7" r="1.65" />
            <circle cx="27.3" cy="52.7" r="1.65" />
            <circle cx="52.7" cy="27.3" r="1.65" />
          </g>
        </symbol>
        <symbol id="ziwei" viewBox="0 0 80 80">
          <use href="#ring" />
          <ellipse
            opacity=".6"
            stroke-width=".9"
            transform="rotate(-32 40 40)"
            cx="40"
            cy="40"
            rx="41"
            ry="13.6"
          />
          <path
            d="m14.5 47.3 10-12.5 10.7 2 8.4-5 5.2 11.6 13-3.7-2.2-15.9-16 8"
            stroke-width="1.35"
          />
          <g fill="currentColor" stroke="none">
            <circle cx="14.5" cy="47.3" r="2" />
            <circle cx="24.5" cy="34.8" r="2.7" />
            <circle cx="35.2" cy="36.8" r="2" />
            <circle cx="48.8" cy="43.4" r="2.6" />
            <circle cx="61.8" cy="39.7" r="2.45" />
            <circle cx="59.6" cy="23.8" r="2.3" />
            <path d="M43.6 23.8Q44.6 30.8 51.6 31.8 44.6 32.8 43.6 39.8 42.6 32.8 35.6 31.8 42.6 30.8 43.6 23.8Z" />
            <circle cx="23" cy="22" r="1.1" />
            <circle cx="47" cy="60" r="1.5" />
            <circle cx="52" cy="55" r=".9" />
            <circle cx="34" cy="52" r="1.3" />
          </g>
        </symbol>
        <symbol id="yi" viewBox="0 0 80 80">
          <use href="#ring" />
          <path
            stroke-width="3.5"
            stroke-linecap="butt"
            d="M22 22.5h36m-36 7h36m-36 7h15m6 0h15m-36 7h15m6 0h15m-36 7h15m6 0h15m-36 7h15m6 0h15"
          />
        </symbol>
      </defs>
    </svg>
  );
}
