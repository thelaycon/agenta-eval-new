import {ReactNode} from "react"

import {ArrowRight} from "@phosphor-icons/react"
import {Spin, Typography} from "antd"
import Link from "next/link"
import {createUseStyles} from "react-jss"

import {JSSTheme} from "@/oss/lib/Types"

const useStyles = createUseStyles((theme: JSSTheme) => ({
    root: {
        display: "flex",
        flexDirection: "column",
        gap: 16,
    },
    header: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
    },
    title: {
        fontSize: 16,
        fontWeight: 600,
        color: theme.colorTextHeading,
        margin: 0,
    },
    viewAllLink: {
        display: "flex",
        alignItems: "center",
        gap: 4,
        fontSize: 13,
        color: theme.colorPrimary,
        textDecoration: "none",
        "&:hover": {
            textDecoration: "underline",
        },
    },
    content: {
        display: "flex",
        flexDirection: "column",
    },
}))

interface WidgetSectionProps {
    title: string
    viewAllHref?: string
    viewAllLabel?: string
    loading?: boolean
    children: ReactNode
    headerExtra?: ReactNode
}

const WidgetSection = ({
    title,
    viewAllHref,
    viewAllLabel = "View All",
    loading = false,
    children,
    headerExtra,
}: WidgetSectionProps) => {
    const classes = useStyles()

    return (
        <div className={classes.root}>
            <div className={classes.header}>
                <Typography.Text className={classes.title}>{title}</Typography.Text>
                <div className="flex items-center gap-3">
                    {headerExtra}
                    {viewAllHref && (
                        <Link href={viewAllHref} className={classes.viewAllLink}>
                            {viewAllLabel}
                            <ArrowRight size={14} />
                        </Link>
                    )}
                </div>
            </div>
            <Spin spinning={loading}>
                <div className={classes.content}>{children}</div>
            </Spin>
        </div>
    )
}

export default WidgetSection
