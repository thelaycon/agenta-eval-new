import {useMemo, useState} from "react"

import {ChatText, Robot, User} from "@phosphor-icons/react"
import {Empty, Select, Tag, Typography} from "antd"
import {useRouter} from "next/router"
import {createUseStyles} from "react-jss"

import {JSSTheme} from "@/oss/lib/Types"

import WidgetSection from "../shared/WidgetSection"

import {useOverviewAnnotations} from "./useOverviewAnnotations"

const useStyles = createUseStyles((theme: JSSTheme) => ({
    statsRow: {
        display: "flex",
        alignItems: "center",
        gap: 16,
        marginBottom: 16,
        flexWrap: "wrap",
    },
    statBadge: {
        display: "flex",
        alignItems: "center",
        gap: 6,
        padding: "4px 10px",
        borderRadius: 6,
        backgroundColor: theme.colorFillSecondary,
        fontSize: 13,
        color: theme.colorText,
    },
    statLabel: {
        color: theme.colorTextSecondary,
    },
    statValue: {
        fontWeight: 600,
    },
    filterRow: {
        display: "flex",
        alignItems: "center",
        gap: 8,
        marginBottom: 12,
    },
    list: {
        display: "flex",
        flexDirection: "column",
        gap: 8,
    },
    listItem: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "10px 12px",
        borderRadius: 8,
        border: `1px solid ${theme.colorBorderSecondary}`,
        backgroundColor: theme.colorBgContainer,
        cursor: "pointer",
        transition: "all 0.15s ease",
        "&:hover": {
            borderColor: theme.colorPrimary,
            backgroundColor: theme.colorFillQuaternary,
        },
    },
    itemLeft: {
        display: "flex",
        alignItems: "center",
        gap: 10,
        flex: 1,
        minWidth: 0,
    },
    itemEvaluator: {
        fontSize: 13,
        fontWeight: 500,
        color: theme.colorText,
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
    },
    itemValue: {
        fontSize: 13,
        fontWeight: 600,
        color: theme.colorPrimary,
        marginLeft: 8,
    },
    itemRight: {
        display: "flex",
        alignItems: "center",
        gap: 8,
        flexShrink: 0,
    },
    originBadge: {
        display: "flex",
        alignItems: "center",
        gap: 4,
        fontSize: 11,
        padding: "2px 6px",
        borderRadius: 4,
    },
    humanBadge: {
        backgroundColor: "#e6f4ff",
        color: "#1677ff",
    },
    autoBadge: {
        backgroundColor: "#f6ffed",
        color: "#52c41a",
    },
    timestamp: {
        fontSize: 12,
        color: theme.colorTextTertiary,
    },
    emptyState: {
        padding: "24px 0",
    },
}))

interface AnnotationsWidgetProps {
    limit?: number
    showViewAll?: boolean
}

const AnnotationsWidget = ({limit = 5, showViewAll = true}: AnnotationsWidgetProps) => {
    const classes = useStyles()
    const router = useRouter()
    const {workspace_id, project_id} = router.query

    const [filterByOrigin, setFilterByOrigin] = useState<"human" | "auto" | null>(null)
    const [filterByEvaluator, setFilterByEvaluator] = useState<string | null>(null)

    const {annotations, stats, loading} = useOverviewAnnotations({
        limit,
        filterByOrigin,
        filterByEvaluator,
    })

    const evaluatorOptions = useMemo(() => {
        return Object.keys(stats.byEvaluator).map((slug) => ({
            label: slug,
            value: slug,
        }))
    }, [stats.byEvaluator])

    const viewAllHref = showViewAll
        ? `/w/${workspace_id}/p/${project_id}/observability`
        : undefined

    const formatAnnotationValue = (ann: any) => {
        const outputs = ann.data?.outputs
        if (!outputs) return null

        // Try to get the first metric value
        const metrics = outputs.metrics || outputs
        if (typeof metrics === "object") {
            const firstKey = Object.keys(metrics)[0]
            if (firstKey) {
                const value = metrics[firstKey]
                if (typeof value === "number") {
                    return value.toFixed(2)
                }
                if (typeof value === "object" && value?.value !== undefined) {
                    return typeof value.value === "number" ? value.value.toFixed(2) : value.value
                }
                return String(value)
            }
        }
        return null
    }

    const getRelativeTime = (dateStr?: string) => {
        if (!dateStr) return ""
        const date = new Date(dateStr)
        const now = new Date()
        const diffMs = now.getTime() - date.getTime()
        const diffMins = Math.floor(diffMs / 60000)
        const diffHours = Math.floor(diffMins / 60)
        const diffDays = Math.floor(diffHours / 24)

        if (diffMins < 1) return "just now"
        if (diffMins < 60) return `${diffMins}m ago`
        if (diffHours < 24) return `${diffHours}h ago`
        if (diffDays < 7) return `${diffDays}d ago`
        return date.toLocaleDateString()
    }

    return (
        <WidgetSection
            title="Recent Annotations"
            viewAllHref={viewAllHref}
            loading={loading}
            headerExtra={
                <div className={classes.filterRow}>
                    <Select
                        placeholder="Origin"
                        allowClear
                        size="small"
                        style={{width: 100}}
                        value={filterByOrigin}
                        onChange={setFilterByOrigin}
                        options={[
                            {label: "Human", value: "human"},
                            {label: "Auto", value: "auto"},
                        ]}
                    />
                    {evaluatorOptions.length > 0 && (
                        <Select
                            placeholder="Evaluator"
                            allowClear
                            size="small"
                            style={{width: 140}}
                            value={filterByEvaluator}
                            onChange={setFilterByEvaluator}
                            options={evaluatorOptions}
                        />
                    )}
                </div>
            }
        >
            <div className={classes.statsRow}>
                <div className={classes.statBadge}>
                    <ChatText size={16} />
                    <span className={classes.statLabel}>Total:</span>
                    <span className={classes.statValue}>{stats.total}</span>
                </div>
                <div className={classes.statBadge}>
                    <User size={16} />
                    <span className={classes.statLabel}>Human:</span>
                    <span className={classes.statValue}>{stats.human}</span>
                </div>
                <div className={classes.statBadge}>
                    <Robot size={16} />
                    <span className={classes.statLabel}>Auto:</span>
                    <span className={classes.statValue}>{stats.auto}</span>
                </div>
            </div>

            {annotations.length === 0 ? (
                <div className={classes.emptyState}>
                    <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description="No annotations found"
                    />
                </div>
            ) : (
                <div className={classes.list}>
                    {annotations.map((ann, index) => {
                        const evaluatorSlug = ann.references?.evaluator?.slug || "Unknown"
                        const value = formatAnnotationValue(ann)
                        const isHuman = ann.origin === "human"

                        return (
                            <div key={ann.id || index} className={classes.listItem}>
                                <div className={classes.itemLeft}>
                                    <Tag color="blue" style={{margin: 0}}>
                                        {evaluatorSlug}
                                    </Tag>
                                    {value && (
                                        <Typography.Text className={classes.itemValue}>
                                            {value}
                                        </Typography.Text>
                                    )}
                                </div>
                                <div className={classes.itemRight}>
                                    <span
                                        className={`${classes.originBadge} ${isHuman ? classes.humanBadge : classes.autoBadge}`}
                                    >
                                        {isHuman ? (
                                            <User size={12} weight="bold" />
                                        ) : (
                                            <Robot size={12} weight="bold" />
                                        )}
                                        {isHuman ? "Human" : "Auto"}
                                    </span>
                                    <Typography.Text className={classes.timestamp}>
                                        {getRelativeTime(ann.created_at)}
                                    </Typography.Text>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </WidgetSection>
    )
}

export default AnnotationsWidget
