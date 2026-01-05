import {useMemo} from "react"

import {useQuery} from "@tanstack/react-query"

import {Filter} from "@/oss/lib/Types"
import {fetchAllPreviewTraces} from "@/oss/services/tracing/api"
import {TraceSpanNode} from "@/oss/services/tracing/types"
import {useAppsData} from "@/oss/state/app"

interface UseOverviewTracesOptions {
    limit?: number
    filters?: Filter[]
    filterByStatus?: "success" | "error" | null
    filterBySpanType?: string | null
}

interface UseOverviewTracesResult {
    traces: TraceSpanNode[]
    loading: boolean
    error: Error | null
    refetch: () => void
}

export const useOverviewTraces = (
    options: UseOverviewTracesOptions = {},
): UseOverviewTracesResult => {
    const {limit = 10, filters = [], filterByStatus = null, filterBySpanType = null} = options
    const {currentApp} = useAppsData()
    const appId = currentApp?.app_id

    const {data, isLoading, error, refetch} = useQuery({
        queryKey: ["overview-traces", appId, limit, filterByStatus, filterBySpanType, filters],
        queryFn: async () => {
            if (!appId) return {traces: [], count: 0}

            const conditions: any[] = []

            // Filter by status
            if (filterByStatus === "error") {
                conditions.push({
                    field: "status_code",
                    operator: "is",
                    value: "STATUS_CODE_ERROR",
                })
            } else if (filterByStatus === "success") {
                conditions.push({
                    field: "status_code",
                    operator: "is",
                    value: "STATUS_CODE_OK",
                })
            }

            // Filter by span type
            if (filterBySpanType) {
                conditions.push({
                    field: "span_type",
                    operator: "is",
                    value: filterBySpanType,
                })
            }

            // Only root traces (invocation type)
            conditions.push({
                field: "trace_type",
                operator: "is",
                value: "invocation",
            })

            // Add custom filters
            filters.forEach((f) => {
                conditions.push({
                    field: f.field,
                    operator: f.operator,
                    value: f.value,
                })
            })

            const params: Record<string, any> = {
                focus: "trace",
                size: limit,
            }

            if (conditions.length > 0) {
                params.filter = JSON.stringify({conditions})
            }

            const response = await fetchAllPreviewTraces(params, appId)

            return response
        },
        enabled: Boolean(appId),
        staleTime: 1000 * 30, // 30 seconds
        refetchOnWindowFocus: false,
    })

    const traces = useMemo(() => {
        if (!data) return []

        // Handle different response formats
        if (Array.isArray(data)) {
            return data as TraceSpanNode[]
        }

        if (data.traces) {
            // If traces is an object with trace_id keys
            if (typeof data.traces === "object" && !Array.isArray(data.traces)) {
                return Object.values(data.traces).flatMap((trace: any) => {
                    if (trace.spans) {
                        return Object.values(trace.spans) as TraceSpanNode[]
                    }
                    return [trace] as TraceSpanNode[]
                })
            }
            return data.traces as TraceSpanNode[]
        }

        if (data.spans) {
            return data.spans as TraceSpanNode[]
        }

        return []
    }, [data])

    return {
        traces,
        loading: isLoading,
        error: error as Error | null,
        refetch,
    }
}
