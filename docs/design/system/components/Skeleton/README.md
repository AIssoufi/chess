# Skeleton

Loading block that follows the exact layout of the final screen.

- Shown only when the wait goes past 200 ms, to avoid a flash.
- The container has `aria-busy="true"`; a status text says what is loading when the wait goes past
  2 s.
- No animation when the player reduces motion.
