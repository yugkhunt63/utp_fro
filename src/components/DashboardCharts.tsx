import type { RevenueOverviewPoint, WeeklyOrderPoint } from "@/types";
import { Card } from "./Card";
import styles from "./DashboardCharts.module.css";

export interface DashboardChartsProps {
  weeklyOrders: WeeklyOrderPoint[];
  revenueSeries: RevenueOverviewPoint[];
  currencySymbol?: string;
  loading?: boolean;
}

export function DashboardCharts({
  weeklyOrders,
  revenueSeries,
  currencySymbol = "₹",
  loading = false,
}: DashboardChartsProps) {
  const maxOrderCount = Math.max(
    1,
    ...weeklyOrders.map((point) => Math.max(point.orders, point.completed))
  );

  const maxRevenueAmount = Math.max(
    1,
    ...revenueSeries.map((point) => point.paid + point.unpaid)
  );

  return (
    <div className={styles.grid}>
      {/* Weekly Order Analytics Chart */}
      <Card as="section" aria-labelledby="weekly-orders-chart-heading">
        <div className={styles.header}>
          <div>
            <h2 id="weekly-orders-chart-heading" className={styles.title}>
              Weekly order analytics
            </h2>
            <p className={styles.subtitle}>
              Total received vs completed print orders (last 7 days)
            </p>
          </div>
          <div className={styles.legend}>
            <span className={styles.legendItem}>
              <span className={styles.legendDotPrimary} aria-hidden="true" />
              <span>Total orders</span>
            </span>
            <span className={styles.legendItem}>
              <span className={styles.legendDotSecondary} aria-hidden="true" />
              <span>Completed</span>
            </span>
          </div>
        </div>

        {loading ? (
          <div className={styles.skeletonBox} aria-hidden="true" />
        ) : weeklyOrders.length === 0 ? (
          <div className={styles.emptyState}>
            Weekly order analytics will appear once backend order metrics load.
          </div>
        ) : (
          <>
            <div
              className={styles.chartArea}
              role="img"
              aria-label="Bar chart of weekly total and completed orders"
            >
              {weeklyOrders.map((point) => {
                const totalHeight = Math.round(
                  (point.orders / maxOrderCount) * 100
                );
                const completedHeight = Math.round(
                  (point.completed / maxOrderCount) * 100
                );
                return (
                  <div key={point.day} className={styles.barCol}>
                    <span className={styles.barValue}>{point.orders}</span>
                    <div className={styles.barGroup}>
                      <div
                        className={styles.barPrimary}
                        style={{ height: `${totalHeight}%` }}
                        title={`${point.day}: ${point.orders} total orders`}
                      />
                      <div
                        className={styles.barSecondary}
                        style={{ height: `${completedHeight}%` }}
                        title={`${point.day}: ${point.completed} completed`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className={styles.dayLabels}>
              {weeklyOrders.map((point) => (
                <span key={point.day} className={styles.dayLabel}>
                  {point.day}
                </span>
              ))}
            </div>
          </>
        )}
      </Card>

      {/* Revenue Overview Chart */}
      <Card as="section" aria-labelledby="revenue-chart-heading">
        <div className={styles.header}>
          <div>
            <h2 id="revenue-chart-heading" className={styles.title}>
              Revenue overview
            </h2>
            <p className={styles.subtitle}>
              Collected vs unpaid revenue breakdown
            </p>
          </div>
          <div className={styles.legend}>
            <span className={styles.legendItem}>
              <span className={styles.legendDotSuccess} aria-hidden="true" />
              <span>Paid</span>
            </span>
            <span className={styles.legendItem}>
              <span className={styles.legendDotWarning} aria-hidden="true" />
              <span>Unpaid</span>
            </span>
          </div>
        </div>

        {loading ? (
          <div className={styles.skeletonBox} aria-hidden="true" />
        ) : revenueSeries.length === 0 ? (
          <div className={styles.emptyState}>
            Revenue series will appear once payment analytics are connected.
          </div>
        ) : (
          <>
            <div
              className={styles.chartArea}
              role="img"
              aria-label="Bar chart of weekly paid and unpaid revenue"
            >
              {revenueSeries.map((point) => {
                const paidHeight = Math.round(
                  (point.paid / maxRevenueAmount) * 100
                );
                const unpaidHeight = Math.round(
                  (point.unpaid / maxRevenueAmount) * 100
                );
                return (
                  <div key={point.day} className={styles.barCol}>
                    <span className={styles.barValue}>
                      {currencySymbol}
                      {point.paid}
                    </span>
                    <div className={styles.barGroup}>
                      <div
                        className={styles.barSuccess}
                        style={{ height: `${paidHeight}%` }}
                        title={`${point.day}: ${currencySymbol}${point.paid} paid`}
                      />
                      <div
                        className={styles.barWarning}
                        style={{ height: `${unpaidHeight}%` }}
                        title={`${point.day}: ${currencySymbol}${point.unpaid} unpaid`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className={styles.dayLabels}>
              {revenueSeries.map((point) => (
                <span key={point.day} className={styles.dayLabel}>
                  {point.day}
                </span>
              ))}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
