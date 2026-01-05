import {useMemo} from "react"

import {
    ChartLine,
    Clock,
    CurrencyDollar,
    Lightning,
    Warning,
    CheckCircle,
} from "@phosphor-icons/react"
import {Spin, Typography} from "antd"
import {createUseStyles} from "react-jss"

import {formatCompactNumber, formatCurrency, formatNumber} from "@/oss/lib/helpers/formatters"
import {JSSTheme} from "@/oss/lib/Types"
import {useObservabilityDashboard} from "@/oss/state/observability"

const useStyles = createUseStyles((theme: JSSTheme) => ({
    grid: {
        display: "grid",
        gridTemplateColumns: "repeat(2, 1fr)",
        gap: 16,
        "@media (min-width: 1200px)": {
            gridTemplateColumns: "repeat(4, 1fr)",
        },
        "@media (max-width: 640px)": {
            gridTemplateColumns: "repeat(1, 1fr)",
        },
    },
    card: {
        display: "flex",
        flexDirection: "column",
        gap: 8,
        padding: 16,
        borderRadius: 12,
        border: `1px solid ${theme.colorBorderSecondary}`,
        backgroundColor: theme.colorBgContainer,
        boxShadow: "0 1px 3px 0 rgb(0 0 0 / 0.05)",
    },
    cardHeader: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
    },
    cardTitle: {
        fontSize: 13,
        fontWeight: 500,
        color: theme.colorTextSecondary,
        margin: 0,
    },
    cardIcon: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: 32,
        height: 32,
        borderRadius: 8,
        backgroundColor: theme.colorFillSecondary,
        color: theme.colorTextSecondary,
    },
    cardValue: {
        fontSize: 24,
        fontWeight: 600,
        color: theme.colorText,
        lineHeight: 1.2,
    },
    cardSubValue: {
        fontSize: 12,
        color: theme.colorTextTertiary,
        display: "flex",
        alignItems: "center",
        gap: 4,
    },
    successText: {
        color: theme.colorSuccess,
    },
    errorText: {
        color: theme.colorError,
    },
    emptyState: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        padding: 40,
        color: theme.colorTextTertiary,
        fontSize: 13,
    },
}))

interface KPICardProps {
    title: string
    value: string
    subValue?: string
    subValueType?: "success" | "error" | "neutral"
    icon: React.ReactNode
}

const KPICard = ({title, value, subValue, subValueType = "neutral", icon}: KPICardProps) => {
    const classes = useStyles()

    const subValueClass =
        subValueType === "success"
            ? classes.successText
            : subValueType === "error"
              ? classes.errorText
              : ""

    return (
        <div className={classes.card}>
            <div className={classes.cardHeader}>
                <Typography.Text className={classes.cardTitle}>{title}</Typography.Text>
                <div className={classes.cardIcon}>{icon}</div>
            </div>
            <Typography.Text className={classes.cardValue}>{value}</Typography.Text>
            {subValue && (
                <Typography.Text className={`${classes.cardSubValue} ${subValueClass}`}>
                    {subValueType === "success" && <CheckCircle size={14} weight="fill" />}
                    {subValueType === "error" && <Warning size={14} weight="fill" />}
                    {subValue}
                </Typography.Text>
            )}
        </div>
    )
}

const KPICards = () => {
    const classes = useStyles()
    const {data, loading} = useObservabilityDashboard()

    const hasData = (data?.total_count ?? 0) > 0

    const kpiData = useMemo(() => {
        if (!data) return null

        const successRate = data.total_count
            ? ((data.total_count - data.total_count * data.failure_rate) / data.total_count) * 100
            : 0

        return {
            totalRequests: formatCompactNumber(data.total_count),
            failureRate: data.failure_rate ? `${formatNumber(data.failure_rate * 100)}% failed` : null,
            successRate: successRate > 0 ? `${formatNumber(successRate)}% success` : null,
            avgLatency: data.avg_latency ? `${formatNumber(data.avg_latency)}ms` : "-",
            totalCost: formatCurrency(data.total_cost),
            avgCost: data.avg_cost ? `Avg: ${formatCurrency(data.avg_cost)}` : null,
            totalTokens: formatCompactNumber(data.total_tokens),
            avgTokens: data.avg_tokens ? `Avg: ${formatCompactNumber(data.avg_tokens)}` : null,
        }
    }, [data])

    if (loading) {
        return (
            <div className={classes.emptyState}>
                <Spin />
            </div>
        )
    }

    if (!hasData || !kpiData) {
        return (
            <div className={classes.emptyState}>
                <ChartLine size={18} />
                <span>No data available</span>
            </div>
        )
    }

    return (
        <div className={classes.grid}>
            <KPICard
                title="Total Requests"
                value={kpiData.totalRequests}
                subValue={kpiData.failureRate || kpiData.successRate || undefined}
                subValueType={kpiData.failureRate ? "error" : "success"}
                icon={<Lightning size={18} weight="duotone" />}
            />
            <KPICard
                title="Avg Latency"
                value={kpiData.avgLatency}
                icon={<Clock size={18} weight="duotone" />}
            />
            <KPICard
                title="Total Cost"
                value={kpiData.totalCost}
                subValue={kpiData.avgCost || undefined}
                icon={<CurrencyDollar size={18} weight="duotone" />}
            />
            <KPICard
                title="Total Tokens"
                value={kpiData.totalTokens}
                subValue={kpiData.avgTokens || undefined}
                icon={<ChartLine size={18} weight="duotone" />}
            />
        </div>
    )
}

export default KPICards
