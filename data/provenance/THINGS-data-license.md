# Owner-supplied THINGS-data license evidence

Recorded 2026-11-27. The owner supplied the following text in response to the specific provenance question about `data/wrangled_embeddings.csv`. This is the evidence basis for the embedding, its CSV concept mapping, dimension labels and allowed derivatives. It does not identify the exact upstream download, model family or the owner's wrangling steps. The current CSV checksum is recorded in `docs/local-data.md` and the private import profile.

The separately supplied `data/object_images_CC0` is covered by the owner's independent image clearance. The 1,854 reference-image exception below does not establish permission for those reference images and is not used as the image permission basis. None of the MATLAB packages below is imported or redistributed by Matchbox. Public release still requires owner approval and an approved minimal export; a local catalog is never a release bundle.

## Supplied text (preserved)

```text
*LICENSE*

Data and code from preprint:
Martin N. Hebart, Oliver Contier, Lina Teichmann, Adam H. Rockter,
Charles Y. Zheng, Alexis Kidder, Anna Corriveau, Maryam Vaziri-Pashkam,
and Chris I. Baker
THINGS-data: A multimodal collection of large-scale datasets for
investigating object representations in brain and behavior
Preprint: <Link will be added>

The data and code used to reproduce the figures are shared using the
CC-BY-4.0 license, with the exceptions stated below.

Full license:
https://creativecommons.org/licenses/by/4.0/

You may share (copy and redistribute in any medium or format) and adapt
(remix, transform, and build open the material for any purpose, even
commercially) this content, under the following terms:

Attribution: You must give appropriate credit, provide a link to the
license, and indicate if changes were made. You may do so in any
reasonable manner, but not in any way that suggests the licensor endorses
you or your use.

*OTHER LICENSES*

==========================
= 1,854 reference images =
==========================
The data come with 1,854 images which were chosen according to CC-BY licenses, to the
best of our knowledge, and small preview versions of the images are shared solely for
academic purposes according to fair use, without attribution. For access to full size
images, please reach out to Martin Hebart.

=======================
= Package tsne Matlab =
=======================
Source: https://lvdmaaten.github.io/tsne/
Copyright (c) Laurens van der Maaten, 2010

=========================
= Function subtightplot =
=========================
Source: https://www.mathworks.com/matlabcentral/fileexchange/39664-subtightplot

Copyright (c) 2012, Felipe G. Nievinski
Copyright (c) 2016, Pekka Kumpulainen
Copyright (c) 2016, Nikolay S.
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright
  notice, this list of conditions and the following disclaimer in
  the documentation and/or other materials provided with the distribution
THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE
LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
POSSIBILITY OF SUCH DAMAGE.

===================
= Function fdr_bh =
===================
Source: https://www.mathworks.com/matlabcentral/fileexchange/27418-fdr_bh

Copyright (c) 2015, David Groppe
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright
  notice, this list of conditions and the following disclaimer in
  the documentation and/or other materials provided with the distribution
THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE
LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
POSSIBILITY OF SUCH DAMAGE.

======================
= Package plotSpread =
======================
Copyright (c) 2017, Jonas
Copyright (c) 2010-2011, Tim Holy
All rights reserved.
```

## Attribution and change notice for this local import

Credit the authors and title above, link to [THINGS-data](https://doi.org/10.7554/eLife.82580) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The author spelling above is preserved from the supplied evidence. No endorsement is claimed.

The owner supplied an already-wrangled 49-dimensional CSV; the earlier wrangling procedure is not supplied. Matchbox selects declared columns, sorts rows by stable concept ID and stores the numeric coordinates unchanged as float64. It joins concept IDs to image filename stems; it does not infer a new upstream mapping. Images are independently cleared, EXIF-oriented, converted to RGB/sRGB, reduced without enlargement, encoded as WebP and stripped of metadata. Full hashes, settings, rights records, review decisions and tool versions are retained in ignored local provenance. No similarity weights are computed in Milestone 3.
