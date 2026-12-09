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

import * as  _ from 'lodash';
import {
    ITrellises,
    IPlot,
    TabId,
    ILegend,
    ILegendEntry,
    LegendSymbol,
    TrellisDesign,
    ZoomRanges
} from '../ITrellising';
import {BaseChartUtilsService} from './BaseChartUtilsService';
import {List} from 'immutable';

export class WaterfallPlotUtilsService extends BaseChartUtilsService {

    public extractLegend(plotsDatas: List<IPlot>, tabId: TabId, trellises: List<ITrellises>): ILegend[] {
        if (!plotsDatas || plotsDatas.size === 0) {
            return [];
        }

        const legends: Array<ILegend> = [];
        let legendEntries: any;
        const title = this.getLegendTitle(tabId, trellises);

        plotsDatas.forEach((plot: IPlot) => {
            const plotData = plot.get('data');
            if (!plotData) {
                return; // Skip plots without data
            }

            const WaterfallPlotData: any = plotData.toJS();
            if (!WaterfallPlotData || !WaterfallPlotData.entries || !Array.isArray(WaterfallPlotData.entries)) {
                return; // Skip if entries is not valid
            }

            legendEntries = _.uniqBy(WaterfallPlotData.entries.map((data) => {
                const legendEntry: ILegendEntry = {
                    label: data.name || 'Unknown',
                    color: data.color || '#000000',
                    symbol: LegendSymbol.CIRCLE
                };
                return legendEntry;
            }), e => JSON.stringify(e));

            const uniqEntriesByColor = [];
            _.chain(legendEntries)
                .groupBy('color')
                .forEach((item) => {
                    if (item && item.length > 0) {
                        for (let i = 1; i < item.length; i++) {
                            item[0].label += ` / ${item[i].label}`;
                        }
                        uniqEntriesByColor.push(item[0]);
                    }
                })
                .value();

            if (uniqEntriesByColor.length > 0) {
                legends.push({entries: uniqEntriesByColor, title: title});
            }
        });

        return _.uniqBy(legends, e => JSON.stringify(e));
    }

    calculateZoomRanges(plots: List<IPlot>, trellisDesign: TrellisDesign, tabId: TabId): ZoomRanges {
        // Check if plots is valid and has data
        if (!plots || plots.size === 0) {
            return {
                x: { min: 0, max: 0 },
                y: { min: -100, max: 100 }
            };
        }

        const xMax = plots.reduce((size, plot): number => {
            // Validate plot exists
            if (!plot) {
                return size;
            }

            // Try to get data first
            const data = plot.get('data');
            if (!data) {
                return size;
            }

            // Now safely get xcategories
            const xcategories = data.get('xcategories');

            // Check if xcategories exists and has size property
            if (xcategories && xcategories.size !== undefined && xcategories.size !== null) {
                return size + xcategories.size;
            }
            return size;
        }, 0);

        // Filter out plots without valid data before processing
        const validPlots = plots.filter(plot => {
            if (!plot) {
                return false;
            }
            const data = plot.get('data');
            if (!data) {
                return false;
            }
            const entries = data.get('entries');
            return entries && entries.size > 0;
        });

        let yMin = 0;
        let yMax = 0;

        if (validPlots && validPlots.size > 0) {
            try {
                const yValues = validPlots
                    .map(plot => {
                        const data = plot.get('data');
                        return data ? data.get('entries') : null;
                    })
                    .filter(entries => entries && entries.size > 0)
                    .flatten(1)
                    .filter(entry => entry && entry.get('y') !== undefined && entry.get('y') !== null)
                    .map(entry => entry.get('y'))
                    .flatten(1)
                    .filter(value => typeof value === 'number' && !isNaN(value));

                if (yValues && yValues.size > 0) {
                    [yMin, yMax] = yValues.reduce((accumulator, currentValue) => {
                        if (typeof currentValue === 'number' && !isNaN(currentValue)) {
                            return [
                                Math.min(currentValue, accumulator[0]),
                                Math.max(currentValue, accumulator[1])
                            ];
                        }
                        return accumulator;
                    }, [0, 0]);
                }
            } catch (error) {
                console.warn('WaterfallPlot: Error calculating y-axis range:', error);
                yMin = 0;
                yMax = 0;
            }
        }

        return {
            x: {
                min: 0,
                max: Math.max(xMax - 1, 0)
            },
            // By default, the plot should show at least the range -100%<y<+100% so that the scale of the bars is obvious.
            // In cases where there are y values > 100% (i.e. tumours could grow by more than 100%) a larger
            // range should be shown by default.
            y: {
                min: yMin > -100 ? -100 : yMin,
                max: yMax > 100 ? yMax : 100
            }
        };
    }

    protected getLegendTitle(tabId: TabId, trellises: any): string {
        switch (tabId) {
            case TabId.TUMOUR_RESPONSE_WATERFALL_PLOT:
                return trellises.getIn([0, 'trellisedBy']);
            default:
                return 'All';
        }
    }
}
