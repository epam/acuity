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

package com.acuity.visualisations.cohorteditor.entity;

import lombok.Data;
import lombok.ToString;

import java.io.Serializable;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "saved_filter_permission")
@Data
@ToString(exclude = "savedFilter")
@NoArgsConstructor
@AllArgsConstructor
public class SavedFilterPermission implements Serializable {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "saved_filter_permission_id_gen")
    @jakarta.persistence.SequenceGenerator(name = "saved_filter_permission_id_gen", sequenceName = "hibernate_sequence", allocationSize = 1)
    private Long id;
    // parent saved filter
    @ManyToOne
    @JoinColumn(name = "saved_filter_id")
    private SavedFilter savedFilter;
    /*
     * the prid of who has access to view/use this saved filter
     */
    private String prid;

    public SavedFilterPermission(SavedFilter savedFilter, String prid) {
        this.savedFilter = savedFilter;
        this.prid = prid;
    }
}
