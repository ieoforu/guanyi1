import { sx } from "./NavSigil.stylex";
import { Show } from "solid-js";

import "./NavSigil.css";
export default function NavSigil(props: { kind: string }) {
  return (
    <>
      <svg
        data-s-navsigil=""
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.2"
        aria-hidden="true"
        class={["nav-sigil", sx.navSigil]}
      >
        <Show
          when={props.kind === "home"}
          fallback={
            <Show
              when={props.kind === "library"}
              fallback={
                <Show
                  when={props.kind === "ziwei"}
                  fallback={
                    <g data-s-navsigil="">
                      <Show
                        when={props.kind === "notebook"}
                        fallback={
                          <>
                            <rect
                              data-s-navsigil=""
                              x="3"
                              y="3"
                              width="18"
                              height="18"
                              rx="1"
                            />
                            <path
                              data-s-navsigil=""
                              d="M9 3v18M15 3v18M3 9h18M3 15h18"
                            />
                            <rect
                              data-s-navsigil=""
                              x="10.5"
                              y="10.5"
                              width="3"
                              height="3"
                              fill="currentColor"
                              stroke="none"
                            />
                          </>
                        }
                      >
                        <path d="M12 6c-3.1-2-6-2.3-10-1v14c4-1.4 7-1.1 10 1 3-2.1 6-2.4 10-1V5c-4-1.3-6.9-1-10 1Zm0 0v14M17 4v7l1.5-1.3L20 11V4.5" />
                      </Show>
                    </g>
                  }
                >
                  <g data-s-navsigil="">
                    <circle
                      data-s-navsigil=""
                      cx="12"
                      cy="12"
                      r="9"
                      opacity=".5"
                    />
                    <path data-s-navsigil="" d="m7 6 2 5 5-1 2 6 3 2" />
                    <path
                      data-s-navsigil=""
                      d="m12 3 1 2 2 1-2 1-1 2-1-2-2-1 2-1z"
                      fill="currentColor"
                      stroke="none"
                    />
                    <circle
                      data-s-navsigil=""
                      cx="9"
                      cy="11"
                      r="1.3"
                      fill="currentColor"
                      stroke="none"
                    />
                    <circle
                      data-s-navsigil=""
                      cx="14"
                      cy="10"
                      r="1.3"
                      fill="currentColor"
                      stroke="none"
                    />
                    <circle
                      data-s-navsigil=""
                      cx="16"
                      cy="16"
                      r="1.3"
                      fill="currentColor"
                      stroke="none"
                    />
                  </g>
                </Show>
              }
            >
              <g data-s-navsigil="">
                <path data-s-navsigil="" d="M4 6h16M4 12h6m4 0h6M4 18h16" />
              </g>
            </Show>
          }
        >
          <g data-s-navsigil="">
            <circle data-s-navsigil="" cx="12" cy="12" r="9" />
            <path data-s-navsigil="" d="M12 3c-7 0-7 9 0 9s7 9 0 9" />
            <circle
              data-s-navsigil=""
              cx="12"
              cy="7.5"
              r="1"
              fill="currentColor"
              stroke="none"
            />
            <circle
              data-s-navsigil=""
              cx="12"
              cy="16.5"
              r="1"
              fill="currentColor"
              stroke="none"
            />
          </g>
        </Show>
      </svg>
    </>
  );
}
