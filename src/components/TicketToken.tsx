import { KeyRound, Store, Ticket } from "lucide-react";
import { CmykStrip } from "./CmykStrip";
import styles from "./TicketToken.module.css";

export interface TicketTokenProps {
  shopName: string;
  token: string;
  pickupCode: string | null;
  missingCodeMessage?: string;
}

export function TicketToken({
  shopName,
  token,
  pickupCode,
  missingCodeMessage = "Open this order in the browser you used at checkout to see your pickup code.",
}: TicketTokenProps) {
  return (
    <section aria-labelledby="printed-ticket-heading" className={styles.ticket}>
      <CmykStrip />
      <div className={styles.top}>
        <div className={styles.headerRow}>
          <Store size={16} aria-hidden="true" />
          <span>{shopName}</span>
        </div>

        <p id="printed-ticket-heading" className={styles.ticketLabel}>
          <Ticket
            size={14}
            style={{ verticalAlign: "-2px", marginRight: "4px" }}
            aria-hidden="true"
          />
          Counter token
        </p>
        <p className={styles.tokenNumber}>{token}</p>
      </div>

      <div className={styles.perforation} aria-hidden="true">
        <span className={styles.notchLeft} />
        <div className={styles.perforationLine} />
        <span className={styles.notchRight} />
      </div>

      <div className={styles.bottom}>
        <div className={styles.pickupHeader}>
          <KeyRound size={14} aria-hidden="true" />
          <span>Pickup code</span>
        </div>
        {pickupCode ? (
          <p className={styles.pickupCode}>{pickupCode}</p>
        ) : (
          <p className={styles.pickupHint}>{missingCodeMessage}</p>
        )}
      </div>
    </section>
  );
}
