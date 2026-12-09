/*
 * Copyright 2021 The University of Manchester
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import {List, Map} from 'immutable';
import {filter} from 'lodash';
import {
    ILegend,
    ILegendEntry,
    IPlot,
    ITrellises,
    LegendSymbol,
    MODIFIED_MUTATION_COLOR,
    TabId,
    TrellisCategory,
    TrellisDesign,
    ZoomRanges
} from '../ITrellising';
import {BaseChartUtilsService} from './BaseChartUtilsService';

export class HeatmapPlotUtilsService extends BaseChartUtilsService {

    static BIOMARKERS_NO_MUTATION_COLOR = '#d6d6d6';
    static BIOMARKERS_NO_MUTATION_LABEL = 'No mutation detected';

    public extractLegend(plotsDatas: List<IPlot>, tabId: TabId, trellises: List<ITrellises>): ILegend[] {
        const legends: Array<ILegend> = [];
        const title = filter(<ITrellises[]>trellises.toJS(), {'category': TrellisCategory.NON_MANDATORY_SERIES})
            .map(x => x.trellisedBy).join(', ');

        const entries = plotsDatas
            .flatMap(plot => <Map<string, any>>plot.getIn(['data', 'entries'])) // get all entries
            .groupBy(k => k.get('color')) // remove duplicates
            .map(k => k.first())
            .toList() // convert back to list
            .map(k => {
                const label: string = k.get('name');
                const legendEntry: ILegendEntry = {
                    color: k.get('color'),
                    label,
                    symbol: LegendSymbol.CIRCLE
                };

                if (legendEntry.color === MODIFIED_MUTATION_COLOR) {
                    legendEntry.className = 'stripped-green-color';
                }

                return legendEntry;
            })
            .toSet()
            .toArray();

        return [{title, entries}];
    }

    calculateZoomRanges(plots: List<IPlot>, trellisDesign: TrellisDesign, tabId): ZoomRanges {
        // Check if plots exists and has data
        if (!plots || plots.size === 0) {
            return {
                x: { min: 1, max: 1 },
                y: { min: 1, max: 1 }
            };
        }

        const x = plots.reduce((size, plot): number => {
            // Validate plot exists
            if (!plot) {
                return size;
            }

            // Check if plot.data exists
            const data = plot.data;
            if (!data) {
                return size;
            }

            // Try to get xcategories
            const xcategories = data.get('xcategories');

            // Check if xcategories exists and has size/length property
            if (xcategories) {
                // Check for Immutable List .size
                if (xcategories.size !== undefined && xcategories.size !== null) {
                    return size + xcategories.size;
                }
                // Check for Array .length
                else if (xcategories.length !== undefined && xcategories.length !== null) {
                    return size + xcategories.length;
                }
            }

            return size;
        }, 0);

        const y = plots.reduce((size, plot): number => {
            // Validate plot exists
            if (!plot) {
                return size;
            }

            // Check if plot.data exists
            const data = plot.data;
            if (!data) {
                return size;
            }

            // Try to get ycategories
            const ycategories = data.get('ycategories');

            // Check if ycategories exists and has size/length property
            if (ycategories) {
                // Check for Immutable List .size
                if (ycategories.size !== undefined && ycategories.size !== null) {
                    return size + ycategories.size;
                }
                // Check for Array .length
                else if (ycategories.length !== undefined && ycategories.length !== null) {
                    return size + ycategories.length;
                }
            }

            return size;
        }, 0);

        return {
            x: {
                min: 1,
                max: Math.max(x, 1)  // Ensure at least 1
            },
            y: {
                min: 1,
                max: Math.max(y, 1)  // Ensure at least 1
            }
        };
    }

    protected getCategoricalXZoomRanges(range: any, plot: IPlot): { min: number, max: number } {

        return {
            min: 1,
            max: 100
        };
    }

    protected getCategoricalYZoomRanges(range: any, plot: IPlot): { min: number, max: number } {

        return {
            min: 1,
            max: 100
        };
    }

    // Additional safety methods for biomarker plots
    getXRange(plots: List<IPlot>): { min: number, max: number } {
        if (!plots || plots.size === 0) {
            return { min: 0, max: 0 };
        }

        try {
            const maxRange = this.getHeatmapPlotRange(plots);
            return {
                min: 1,
                max: Math.max(maxRange, 1)
            };
        } catch (error) {
            console.warn('HeatmapPlot: Error calculating X range:', error);
            return { min: 1, max: 1 };
        }
    }

    getHeatmapPlotRange(plots: List<IPlot>): number {
        if (!plots || plots.size === 0) {
            return 0;
        }

        return plots.reduce((size, plot): number => {
            if (!plot) {
                return size;
            }

            const data = plot.get('data');
            if (!data) {
                return size;
            }

            const xcategories = data.get('xcategories');
            if (!xcategories) {
                return size;
            }

            let categoriesLength = 0;
            if (xcategories.size !== undefined && xcategories.size !== null) {
                categoriesLength = xcategories.size;
            } else if (xcategories.length !== undefined && xcategories.length !== null) {
                categoriesLength = xcategories.length;
            } else if (typeof xcategories.toJS === 'function') {
                const categoriesArray = xcategories.toJS();
                if (Array.isArray(categoriesArray)) {
                    categoriesLength = categoriesArray.length;
                }
            }

            return Math.max(size, categoriesLength);
        }, 0);
    }

    getRange(plots: List<IPlot>): ZoomRanges {
        if (!plots || plots.size === 0) {
            return {
                x: { min: 1, max: 1 },
                y: { min: 1, max: 1 }
            };
        }

        try {
            return {
                x: this.getXRange(plots),
                y: this.getYRange(plots)
            };
        } catch (error) {
            console.warn('HeatmapPlot: Error calculating ranges:', error);
            return {
                x: { min: 1, max: 1 },
                y: { min: 1, max: 1 }
            };
        }
    }

    getYRange(plots: List<IPlot>): { min: number, max: number } {
        if (!plots || plots.size === 0) {
            return { min: 1, max: 1 };
        }

        try {
            const maxRange = plots.reduce((size, plot): number => {
                if (!plot) {
                    return size;
                }

                const data = plot.get('data');
                if (!data) {
                    return size;
                }

                const ycategories = data.get('ycategories');
                if (!ycategories) {
                    return size;
                }

                let categoriesLength = 0;
                if (ycategories.size !== undefined && ycategories.size !== null) {
                    categoriesLength = ycategories.size;
                } else if (ycategories.length !== undefined && ycategories.length !== null) {
                    categoriesLength = ycategories.length;
                } else if (typeof ycategories.toJS === 'function') {
                    const categoriesArray = ycategories.toJS();
                    if (Array.isArray(categoriesArray)) {
                        categoriesLength = categoriesArray.length;
                    }
                }

                return Math.max(size, categoriesLength);
            }, 0);

            return {
                min: 1,
                max: Math.max(maxRange, 1)
            };
        } catch (error) {
            console.warn('HeatmapPlot: Error calculating Y range:', error);
            return { min: 1, max: 1 };
        }
    }
}
