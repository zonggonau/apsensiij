'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Maximize2, Minimize2, BarChart3, PieChart, TrendingUp, Users } from 'lucide-react'

interface FullscreenChartProps {
  title: string
  description?: string
  children: React.ReactNode
  icon?: React.ReactNode
  className?: string
}

export default function FullscreenChart({ 
  title, 
  description, 
  children, 
  icon = <BarChart3 className="h-5 w-5" />,
  className = ""
}: FullscreenChartProps) {
  const [isFullscreen, setIsFullscreen] = useState(false)

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen)
  }

  const chartContent = (
    <Card className={`${isFullscreen ? 'fixed inset-0 z-50 m-0 rounded-none' : ''} ${className}`}>
      <CardHeader className={isFullscreen ? 'pb-4' : 'pb-2'}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {icon}
            <div>
              <CardTitle className={isFullscreen ? 'text-2xl' : 'text-lg'}>{title}</CardTitle>
              {description && (
                <CardDescription className={isFullscreen ? 'text-base' : 'text-sm'}>
                  {description}
                </CardDescription>
              )}
            </div>
          </div>
          <Button
            variant="outline"
            size={isFullscreen ? "default" : "sm"}
            onClick={toggleFullscreen}
            className="flex items-center gap-2"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-4 w-4" />
                Keluar Fullscreen
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" />
                Fullscreen
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent className={isFullscreen ? 'flex-1 overflow-auto' : ''}>
        <div className={isFullscreen ? 'h-full min-h-[600px]' : 'h-80'}>
          {children}
        </div>
      </CardContent>
    </Card>
  )

  return chartContent
}