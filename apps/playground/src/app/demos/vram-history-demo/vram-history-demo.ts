import { Component } from '@angular/core';
import { NECharts } from '@neural/angular-ui';

@Component({
  selector: 'app-vram-history-demo',
  imports: [NECharts],
  template: `<n-echarts [options]="options" height="96px" />`,
})
export class VramHistoryDemo {
  protected readonly options = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15, 15, 28, 0.9)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      borderWidth: 1,
      textStyle: { color: 'rgba(255, 255, 255, 0.9)', fontSize: 11 },
    },
    grid: {
      top: '15px',
      bottom: '5px',
      left: '0px',
      right: '0px',
      containLabel: false,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
      show: false,
    },
    yAxis: {
      type: 'value',
      show: false,
    },
    series: [
      {
        name: 'VRAM Usage (GB)',
        type: 'line',
        smooth: true,
        symbol: 'none',
        lineStyle: {
          width: 2,
          color: '#7B5CF6',
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(123, 92, 246, 0.4)' },
              { offset: 1, color: 'rgba(123, 92, 246, 0.0)' },
            ],
          },
        },
        data: [4.2, 5.8, 6.1, 5.4, 7.8, 8.4, 9.4, 8.9, 9.2, 9.4],
      },
    ],
  };
}
