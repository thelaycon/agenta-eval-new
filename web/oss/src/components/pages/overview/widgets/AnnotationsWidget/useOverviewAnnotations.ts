import {useMemo} from "react"

import {useQuery} from "@tanstack/react-query"

import {formatDay} from "@/oss/lib/helpers/dateTimeHelper"
import {AnnotationDto} from "@/oss/lib/hooks/useAnnotations/types"
import {queryAllAnnotations} from "@/oss/services/annotations/api"
import {useAppsData} from "@/oss/state/app"
import {getOrgValues} from "@/oss/state/org"

interface AnnotationStats {
    total: number
    human: number
    auto: number
    byEvaluator: Record<string, number>
}

interface UseOverviewAnnotationsOptions {
    limit?: number
    filterByOrigin?: "human" | "auto" | null
    filterByEvaluator?: string | null
}

interface UseOverviewAnnotationsResult {
    annotations: AnnotationDto[]
    stats: AnnotationStats
    loading: boolean
    error: Error | null
    refetch: () => void
}

export const useOverviewAnnotations = (
    options: UseOverviewAnnotationsOptions = {},
): UseOverviewAnnotationsResult => {
    const {limit = 10, filterByOrigin = null, filterByEvaluator = null} = options
    const {currentApp} = useAppsData()
    const appId = currentApp?.app_id

    const {data, isLoading, error, refetch} = useQuery({
        queryKey: ["overview-annotations", appId, limit],
        queryFn: async () => {
            if (!appId) return {annotations: [], count: 0}

            const response = await queryAllAnnotations({
                annotation: {
                    references: [
                        {
                            id: appId,
                            "attributes.key": "application",
                        },
                    ],
                },
            })

            return response
        },
        enabled: Boolean(appId),
        staleTime: 1000 * 60, // 1 minute
        refetchOnWindowFocus: false,
    })

    const {selectedOrg} = getOrgValues()
    const members = selectedOrg?.default_workspace?.members || []

    const processedData = useMemo(() => {
        const rawAnnotations = data?.annotations || []

        // Transform annotations
        const annotations: AnnotationDto[] = rawAnnotations.map((ann) => ({
            ...ann,
            createdAt: formatDay({date: ann.created_at}),
            createdBy:
                members.find((m) => m.user.id === ann.created_by_id)?.user.username ||
                ann.created_by_id,
            createdById: ann.created_by_id,
        }))

        // Compute stats
        const stats: AnnotationStats = {
            total: annotations.length,
            human: annotations.filter((a) => a.origin === "human").length,
            auto: annotations.filter((a) => a.origin === "auto").length,
            byEvaluator: {},
        }

        annotations.forEach((ann) => {
            const slug = ann.references?.evaluator?.slug || "unknown"
            stats.byEvaluator[slug] = (stats.byEvaluator[slug] || 0) + 1
        })

        // Apply filters
        let filtered = annotations

        if (filterByOrigin) {
            filtered = filtered.filter((a) => a.origin === filterByOrigin)
        }

        if (filterByEvaluator) {
            filtered = filtered.filter((a) => a.references?.evaluator?.slug === filterByEvaluator)
        }

        // Sort by created_at descending and limit
        filtered = filtered
            .sort((a, b) => {
                const dateA = new Date(a.created_at || 0).getTime()
                const dateB = new Date(b.created_at || 0).getTime()
                return dateB - dateA
            })
            .slice(0, limit)

        return {annotations: filtered, stats}
    }, [data, members, filterByOrigin, filterByEvaluator, limit])

    return {
        annotations: processedData.annotations,
        stats: processedData.stats,
        loading: isLoading,
        error: error as Error | null,
        refetch,
    }
}
