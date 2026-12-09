import { Component, output } from '@angular/core';
import {
  NCard,
  NCardContent,
  NCardDescription,
  NCardHeader,
  NCardTitle,
  NDataView,
  NGridItem,
  NIcon,
  NListItem,
  NSelectButton,
  NTable,
  NTemplate,
  type NTableColumn,
} from '@neural/angular-ui';

@Component({
  selector: 'app-data-display-demo',
  imports: [
    NCard,
    NCardContent,
    NCardDescription,
    NCardHeader,
    NCardTitle,
    NDataView,
    NGridItem,
    NIcon,
    NListItem,
    NSelectButton,
    NTable,
    NTemplate,
  ],
  templateUrl: './data-display-demo.html',
})
export class DataDisplayDemo {
  readonly rowAction = output<string>();

  tableSearchQuery = '';
  tableStatusFilter = 'All';
  tableSelection: any[] = [];
  readonly tableStatusOptions = ['All', 'Done', 'Running'];

  readonly interactiveTableColumns: NTableColumn[] = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'model', label: 'Model' },
    { key: 'resolution', label: 'Resolution' },
    { key: 'frames', label: 'Frames', align: 'end' },
    { key: 'status', label: 'Status' },
    { key: 'eta', label: 'ETA' },
  ];

  readonly interactiveTableData = [
    {
      id: 1,
      name: 'Anime Episode 12.mp4',
      model: 'Real-ESRGAN x4',
      resolution: '1080p → 4K',
      frames: '22,080',
      status: 'Processing',
      eta: '1h 42m',
    },
    {
      id: 2,
      name: 'Cinematic Short.mp4',
      model: 'Real-ESRGAN x2',
      resolution: '720p → 4K',
      frames: '12,540',
      status: 'Done',
      eta: '—',
    },
    {
      id: 3,
      name: 'Interview Footage.mp4',
      model: 'GFPGAN v1.3',
      resolution: '1080p → 4K',
      frames: '32,160',
      status: 'Queued',
      eta: '4h 20m',
    },
    {
      id: 4,
      name: 'Documentary.mp4',
      model: 'SwinIR',
      resolution: '480p → 4K',
      frames: '48,240',
      status: 'Failed',
      eta: '—',
    },
    {
      id: 5,
      name: 'Music Video.mp4',
      model: 'Real-ESRGAN x4',
      resolution: '1080p → 4K',
      frames: '18,300',
      status: 'Done',
      eta: '—',
    },
    {
      id: 6,
      name: 'B-Roll Clip.mp4',
      model: 'Real-ESRGAN x2',
      resolution: '1080p → 4K',
      frames: '5,400',
      status: 'Processing',
      eta: '25m',
    },
    {
      id: 7,
      name: 'Timelapse Sunset.mp4',
      model: 'SwinIR',
      resolution: '1080p → 4K',
      frames: '15,000',
      status: 'Queued',
      eta: '1h 10m',
    },
    {
      id: 8,
      name: 'Drone Landscape.mp4',
      model: 'Real-ESRGAN x4',
      resolution: '720p → 1080p',
      frames: '9,800',
      status: 'Done',
      eta: '—',
    },
  ];

  get filteredTableData() {
    return this.interactiveTableData.filter((item) => {
      const q = this.tableSearchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q);
      const matchesStatus =
        this.tableStatusFilter === 'All' ||
        (this.tableStatusFilter === 'Done' && item.status === 'Done') ||
        (this.tableStatusFilter === 'Running' && item.status === 'Processing');
      return matchesSearch && matchesStatus;
    });
  }

  dataViewLayout: 'grid' | 'list' = 'grid';

  readonly dataViewModels = [
    {
      id: 1,
      name: 'Real-ESRGAN x4',
      detail: '4× · Best quality',
      status: 'Installed',
      vram: '8 GB VRAM',
      state: 'installed',
    },
    {
      id: 2,
      name: 'Real-ESRGAN x2',
      detail: '2× · Fast',
      status: 'Active',
      vram: '4 GB VRAM',
      state: 'active',
    },
    {
      id: 3,
      name: 'GFPGAN v1.3',
      detail: 'Face restore',
      status: 'Available',
      vram: '5 GB VRAM',
      state: 'available',
    },
    {
      id: 4,
      name: 'SwinIR',
      detail: 'Denoising',
      status: 'Available',
      vram: '3 GB VRAM',
      state: 'available',
    },
  ];
}
