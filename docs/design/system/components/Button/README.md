# Button

Action button, in four variants and three sizes, plus the square icon button.

## Variants

| Class                  | When                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------- |
| `ec-btn--primary`      | The main action of the screen, one per area (Jouer, Rechercher, Commencer, Accepter). |
| `ec-btn--secondary`    | Secondary actions (Proposer nulle, Revoir la partie, Refuser).                        |
| `ec-btn--danger`       | Destructive action that opens a confirmation (Abandonner, Supprimer le compte).       |
| `ec-btn--solid-danger` | The confirm button in the modal of a destructive action.                              |
| `ec-btn--ghost`        | Discreet action link (Continuer sans compte, Mot de passe oublié).                    |

Sizes: `ec-btn--sm` 40 px (`control-sm`), default 48 px (`control-md`), `ec-btn--lg` 52 px
(`control-lg`). Icon button: `ec-icon-btn`, 44 × 44 px, with a required `aria-label`.

## Rules

- A link that changes the screen is an `<a class="ec-btn">`; an action in place is a `<button>`.
- Disabled: the `disabled` attribute and a label that says why or until when.
- Keyboard focus: a 2 px `brass-ink` outline, offset 2 px, never removed.
