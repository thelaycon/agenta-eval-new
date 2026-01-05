import {useState} from "react"

import {
    CheckCircle,
    Clock,
    Robot,
    TreeStructure,
    Warning,
    Wrench,
    XCircle,
} from "@phosphor-icons/react"
import {Empty, Select, Typography} from "antd"
import {useRouter} from "next/router"
import {createUseStyles} from "react-jss"

import {formatLatency} from "@/oss/lib/helpers/formatters"
import {JSSTheme} from "@/oss/lib/Types"
import {TraceSpanNode} from "@/oss/services/tracing/types"

import WidgetSection from "../shared/WidgetSection"

import {useOverviewTraces} from "./useOverviewTraces"

const useStyles = createUseStyles((theme: JSSTheme) => ({
    filterRow: {
        display: "flex",
        alignItems: "center",
        gap: 8,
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
    spanTypeIcon: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: 28,
        height: 28,
        borderRadius: 6,
        backgroundColor: theme.colorFillSecondary,
        color: theme.colorTextSecondary,
        flexShrink: 0,
    },
    itemName: {
        fontSize: 13,
        fontWeight: 500,
        color: theme.colorText,
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
        maxWidth: 200,
    },
    itemRight: {
        display: "flex",
        alignItems: "center",
        gap: 12,
        flexShrink: 0,
    },
    statusBadge: {
        display: "flex",
        alignItems: "center",
        gap: 4,
        fontSize: 12,
        fontWeight: 500,
    },
    statusSuccess: {
        color: theme.colorSuccess,
    },
    statusError: {
        color: theme.colorError,
    },
    statusUnset: {
        color: theme.colorTextTertiary,
    },
    duration: {
        display: "flex",
        alignItems: "center",
        gap: 4,
        fontSize: 12,
        color: theme.colorTextSecondary,
    },
    timestamp: {
        fontSize: 12,
        color: theme.colorTextTertiary,
        minWidth: 60,
        textAlign: "right" as const,
    },
    emptyState: {
        padding: "24px 0",
    },
}))

const SPAN_TYPE_ICONS: Record<string, React.ReactNode> = {
    agent: <Robot size={16} weight="duotone" />,
    workflow: <TreeStructure size={16} weight="duotone" />,
    chain: <TreeStructure size={16} weight="duotone" />,
    tool: <Wrench size={16} weight="duotone" />,
    llm: <Robot size={16} weight="duotone" />,
    chat: <Robot size={16} weight="duotone" />,
}

interface RecentTracesWidgetProps {
    limit?: number
    showViewAll?: boolean
}

const RecentTracesWidget = ({limit = 5, showViewAll = true}: RecentTracesWidgetProps) => {
    const classes = useStyles()
    const router = useRouter()
    const {workspace_id, project_id} = router.query

    const [filterByStatus, setFilterByStatus] = useState<"success" | "error" | null>(null)
    const [filterBySpanType, setFilterBySpanType] = useState<string | null>(null)

    const {traces, loading} = useOverviewTraces({
        limit,
        filterByStatus,
        filterBySpanType,
    })

    const viewAllHref = showViewAll
        ? `/w/${workspace_id}/p/${project_id}/observability`
        : undefined

    const getSpanName = (trace: TraceSpanNode) => {
        return trace.span_name || trace.span_type || "Trace"
    }

    const getSpanTypeIcon = (spanType?: string) => {
        if (!spanType) return <TreeStructure size={16} weight="duotone" />
        return SPAN_TYPE_ICONS[spanType.toLowerCase()] || <TreeStructure size={16} weight="duotone" />
    }

    const getStatusInfo = (trace: TraceSpanNode) => {
        const status = trace.status_code
        if (status === "STATUS_CODE_OK") {
            return {
                icon: <CheckCircle size={14} weight="fill" />,
                label: "Success",
                className: classes.statusSuccess,
            }
        }
        if (status === "STATUS_CODE_ERROR") {
            return {
                icon: <XCircle size={14} weight="fill" />,
                label: "Error",
                className: classes.statusError,
            }
        }
        return {
            icon: <Warning size={14} />,
            label: "Unset",
            className: classes.statusUnset,
        }
    }

    const getDuration = (trace: TraceSpanNode) => {
        if (trace.start_time && trace.end_time) {
            const start = new Date(trace.start_time).getTime()
            const end = new Date(trace.end_time).getTime()
            const durationMs = end - start
            return formatLatency(durationMs / 1000) // Convert to seconds for formatLatency
        }
        return null
    }

    const getRelativeTime = (trace: TraceSpanNode) => {
        const dateStr = trace.created_at || trace.start_time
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

    const handleTraceClick = (trace: TraceSpanNode) => {
        router.push({
            pathname: `/w/${workspace_id}/p/${project_id}/observability`,
            query: {trace: trace.trace_id},
        })
    }

    return (
        <WidgetSection
            title="Recent Traces"
            viewAllHref={viewAllHref}
            loading={loading}
            headerExtra={
                <div className={classes.filterRow}>
                    <Select
                        placeholder="Status"
                        allowClear
                        size="small"
                        style={{width: 100}}
                        value={filterByStatus}
                        onChange={setFilterByStatus}
                        options={[
                            {label: "Success", value: "success"},
                            {label: "Error", value: "error"},
                        ]}
                    />
                    <Select
                        placeholder="Type"
                        allowClear
                        size="small"
                        style={{width: 110}}
                        value={filterBySpanType}
                        onChange={setFilterBySpanType}
                        options={[
                            {label: "Agent", value: "agent"},
                            {label: "Workflow", value: "workflow"},
                            {label: "Chain", value: "chain"},
                            {label: "LLM", value: "llm"},
                            {label: "Tool", value: "tool"},
                        ]}
                    />
                </div>
            }
        >
            {traces.length === 0 ? (
                <div className={classes.emptyState}>
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No traces found" />
                </div>
            ) : (
                <div className={classes.list}>
                    {traces.map((trace, index) => {
                        const statusInfo = getStatusInfo(trace)
                        const duration = getDuration(trace)

                        return (
                            <div
                                key={trace.span_id || index}
                                className={classes.listItem}
                                onClick={() => handleTraceClick(trace)}
                            >
                                <div className={classes.itemLeft}>
                                    <div className={classes.spanTypeIcon}>
                                        {getSpanTypeIcon(trace.span_type)}
                                    </div>
                                    <Typography.Text className={classes.itemName}>
                                        {getSpanName(trace)}
                                    </Typography.Text>
                                </div>
                                <div className={classes.itemRight}>
                                    <span className={`${classes.statusBadge} ${statusInfo.className}`}>
                                        {statusInfo.icon}
                                        {statusInfo.label}
                                    </span>
                                    {duration && (
                                        <span className={classes.duration}>
                                            <Clock size={12} />
                                            {duration}
                                        </span>
                                    )}
                                    <Typography.Text className={classes.timestamp}>
                                        {getRelativeTime(trace)}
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

export default RecentTracesWidget
